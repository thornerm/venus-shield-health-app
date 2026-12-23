// base44/functions/set-agent-active/entry.ts
// Activates or deactivates a governed agent passport.
//
// Only the passport's owner, its creator, or a governance admin may change the
// runtime state. The passport boundary fields themselves stay governed by the
// ShieldAgent write rules (admin only), which is why this runs
// through the service role — so the caller is authorized explicitly below.

import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";

const json = (body, status = 200) => Response.json(body, { status });

export default async function (req) {
  try {
    if (req.method !== "POST") return json({ error: "POST only" }, 405);

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const recordId = body?.agent_record_id;
    const isActive = body?.is_active;
    if (typeof recordId !== "string" || !recordId.trim() || recordId.length > 128 || typeof isActive !== "boolean") {
      return json({ error: "agent_record_id and is_active (boolean) are required" }, 400);
    }

    // Resolve access as the caller before elevating this one runtime-state write.
    const agent = await base44.entities.ShieldAgent.get(recordId).catch((e) => (e.status === 404 || e.status === 403 ? null : Promise.reject(e)));
    if (!agent) return json({ error: "Passport not found or access denied" }, 404);

    // The write below runs as the service role, so being able to read a passport
    // is not authorization. Only its owner, its creator or an admin may switch it.
    const isAdmin = user.role === "admin";
    const callerEmail = String(user.email || "").toLowerCase();
    const isOwner = !!callerEmail && callerEmail === String(agent.owner_email || "").toLowerCase();
    const isCreator = !!agent.created_by_id && agent.created_by_id === user.id;
    if (!isAdmin && !isOwner && !isCreator) {
      return json({ error: "Only the passport's owner or a governance admin can change its runtime state." }, 403);
    }

    // A formally revoked passport must go through renewal and credential cleanup.
    if (isActive && agent.is_active === false && agent.review_status === "needs_attention") {
      return json({ error: "This passport was revoked. An admin must renew it before it can be activated." }, 409);
    }
    // A paused passport may only be reactivated by an admin.
    if (isActive && agent.is_active === false && !isAdmin) {
      return json({ error: "Only a governance admin can reactivate a revoked passport." }, 403);
    }
    const db = base44.asServiceRole.entities;

    const history = Array.isArray(agent.version_history) ? agent.version_history : [];
    const updated = await db.ShieldAgent.update(recordId, {
      is_active: isActive,
      version_history: [
        ...history,
        {
          version: agent.passport_version || 1,
          changed_by: `${user.full_name || ""} <${user.email || ""}>`.trim(),
          changed_at: new Date().toISOString(),
          summary: isActive ? "Agent activated" : "Agent deactivated",
          snapshot: { is_active: isActive },
        },
      ],
    });

    return json({ id: recordId, is_active: updated.is_active });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}