import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";

export default async function(req) {
  try {
    if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 });
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => e.status === 401 ? null : Promise.reject(e));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Only a governance admin can revoke or renew a passport." }, { status: 403 });
    const { agent_record_id: id, action, reason, new_expiry: expiry } = await req.json().catch(() => ({}));
    if (typeof id !== "string" || !id.trim() || id.length > 128 || !["revoke", "renew"].includes(action) || typeof reason !== "string" || !reason.trim() || reason.length > 2000) {
      return Response.json({ error: "A passport, action and reason are required." }, { status: 400 });
    }
    if (action === "renew" && (typeof expiry !== "string" || !Number.isFinite(Date.parse(expiry)) || Date.parse(expiry) <= Date.now())) {
      return Response.json({ error: "A future expiration date is required." }, { status: 400 });
    }
    const db = base44.asServiceRole.entities;
    const agent = await db.ShieldAgent.get(id).catch((e) => e.status === 404 ? null : Promise.reject(e));
    if (!agent) return Response.json({ error: "Agent not found." }, { status: 404 });
    const retryRevocation = action === "revoke" && agent.is_active === false && agent.review_status === "needs_attention";
    if (action === "revoke" && agent.is_active === false && !retryRevocation) return Response.json({ error: "This passport is already inactive." }, { status: 409 });
    const timestamp = new Date().toISOString();
    const actor = `${user.full_name || ""} <${user.email || ""}>`.trim();
    const why = reason.trim();
    const version = action === "renew" ? (agent.passport_version || 1) + 1 : (agent.passport_version || 1);
    const summary = action === "renew" ? `Passport renewed until ${expiry}: ${why}` : `Passport revoked: ${why}`;
    const history = [...(Array.isArray(agent.version_history) ? agent.version_history : []), { version, changed_by: actor, changed_at: timestamp, summary }];
    // A previous revocation may have disabled the passport but failed to revoke
    // its credentials. Clear those credentials before reactivating it.
    if (action === "renew" && agent.is_active === false && agent.review_status === "needs_attention") {
      let result;
      do {
        result = await db.AgentApiKey.updateMany({ agent_id: agent.agent_id, status: "active" }, { $set: { status: "revoked", revoked_at: timestamp, revoked_by: actor } });
      } while (result?.has_more);
    }
    if (!retryRevocation) {
      await db.ShieldAgent.update(id, action === "renew"
        ? { passport_expires_at: expiry, passport_version: version, is_active: true, review_status: "reviewed", version_history: history }
        : { is_active: false, review_status: "needs_attention", version_history: history });
    }
    let credentialsFailed = false;
    if (action === "revoke") {
      try {
        let result;
        do {
          result = await db.AgentApiKey.updateMany({ agent_id: agent.agent_id, status: "active" }, { $set: { status: "revoked", revoked_at: timestamp, revoked_by: actor } });
        } while (result?.has_more);
      } catch (e) {
        console.error("Credential revocation failed; passport remains disabled", e);
        credentialsFailed = true;
      }
    }
    await db.ActionRecord.create({
      agent_id: agent.agent_id, agent_name: agent.name, action_type: action === "renew" ? "renew_passport" : "revoke_passport", target_system: "governance",
      amount_usd: 0, params: action === "renew" ? { new_expiry: expiry, reason: why } : { reason: why },
      decision: action === "renew" ? "allow" : "blocked", status: action === "renew" ? "executed" : "blocked",
      requested_by: actor, decided_by: actor, decided_date: timestamp,
      reasons: [action === "renew" ? `Passport renewed by ${actor} until ${expiry}: ${why}` : `Passport disabled by ${actor}: ${why}. ${credentialsFailed ? "Credential revocation failed; retry required." : "Active credentials revoked."}`],
      blast_radius_score: action === "renew" ? 1 : 4, reversibility: action === "renew" ? "reversible" : "partially_reversible",
    });
    if (credentialsFailed) return Response.json({ ok: false, error: "The passport is disabled, but some credentials could not be revoked. Retry credential revocation before renewal." });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message || "Passport update failed." }, { status: 500 });
  }
}