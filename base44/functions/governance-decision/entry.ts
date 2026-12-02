// base44/functions/governance-decision/entry.ts
// The single place a human decision on a pending governance item is applied.
// Everything the console used to enforce only in the browser — admin role,
// segregation of duties, stale / expired / single-use checks — is re-checked
// here against the signed-in user, so a crafted client call cannot bypass it.
//
//   POST /functions/governance-decision
//   { kind: "agent" | "action", decision: "approve" | "deny", id, reason }

import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

const now = () => new Date().toISOString();

function displayOf(user) {
  const name = user.full_name || "Unknown user";
  return user.email ? `${name} <${user.email}>` : name;
}

/** The email inside an attributed string such as "Ada Lovelace <ada@acme.com>". */
function emailIn(value) {
  const match = /<([^>]+)>/.exec(String(value || ""));
  return (match ? match[1] : "").trim().toLowerCase();
}

export default async function (req) {
  try {
    if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 });

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") {
      return Response.json({ ok: false, error: "Only a governance admin can approve or deny this request." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const { kind, decision, id } = body;
    const reasonText = typeof body.reason === "string" ? body.reason : "";
    if (!["agent", "action"].includes(kind) || !["approve", "deny"].includes(decision) || !id) {
      return Response.json({ ok: false, error: "kind, decision and id are required." }, { status: 400 });
    }

    const decidedBy = displayOf(user);
    const actorEmail = (user.email || "").toLowerCase();

    // Segregation of duties: nobody decides their own request or their own agent's.
    const selfApprovalError = (requester, ownerEmail) => {
      if (requester && actorEmail && emailIn(requester) === actorEmail) {
        return "Self-approval is not permitted: you requested this action, so you cannot approve or deny it.";
      }
      if (requester && String(requester) === decidedBy) {
        return "Self-approval is not permitted: you requested this action, so you cannot approve or deny it.";
      }
      if (ownerEmail && actorEmail && String(ownerEmail).toLowerCase() === actorEmail) {
        return "Self-approval is not permitted: you are the owner of this agent, so you cannot approve or deny its request.";
      }
      return null;
    };

    if (kind === "agent") {
      const request = await base44.asServiceRole.entities.AgentApprovalRequest.get(id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!request) return Response.json({ ok: false, error: "Request not found." }, { status: 404 });

      const refused = selfApprovalError(request.requested_by, request.owner_email);
      if (refused) return Response.json({ ok: false, error: refused }, { status: 403 });
      if (request.status !== "pending") {
        return Response.json({ ok: false, error: `This request is already ${request.status}. Stale decisions are rejected.` }, { status: 409 });
      }

      const history = [...(request.decision_history || []), {
        actor: decidedBy,
        action: decision === "approve" ? "approved" : "denied",
        reason: reasonText || (decision === "approve" ? "Approved." : "Denied."),
        timestamp: now(),
      }];

      if (decision === "deny") {
        await base44.asServiceRole.entities.AgentApprovalRequest.update(id, {
          status: "denied",
          decided_by: decidedBy,
          decided_date: now(),
          decision_history: history,
          reasons: [...(request.reasons || []), `Denied by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : ". Passport not provisioned."}`],
        });
        return Response.json({ ok: true, request });
      }

      if (request.request_type === "modified_passport") {
        const found = await base44.asServiceRole.entities.ShieldAgent.filter({ agent_id: request.agent_id });
        const existing = (Array.isArray(found) ? found : found?.items || [])[0];
        if (!existing) {
          return Response.json({ ok: false, error: `Agent ${request.agent_id} no longer exists.` }, { status: 404 });
        }
        const newVersion = (existing.passport_version || 1) + 1;
        const agent = await base44.asServiceRole.entities.ShieldAgent.update(existing.id, {
          systems: request.systems || [],
          financial_limit_usd: request.financial_limit_usd || 0,
          financial_limit_mode: request.financial_limit_mode || "approval_threshold",
          autonomy_level: request.autonomy_level || existing.autonomy_level,
          prohibited_actions: request.prohibited_actions || [],
          data_permissions: request.data_permissions || [],
          passport_version: newVersion,
          version_history: [...(existing.version_history || []), { version: newVersion, changed_by: decidedBy, changed_at: now(), summary: `Passport modified on approval of ${request.request_uid || id}.` }],
        });
        await base44.asServiceRole.entities.AgentApprovalRequest.update(id, {
          status: "approved",
          decided_by: decidedBy,
          decided_date: now(),
          resulting_agent_record_id: existing.id,
          decision_history: history,
          reasons: [...(request.reasons || []), `Approved by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : ". Passport updated."}`],
        });
        return Response.json({ ok: true, agent, request });
      }

      const agent = await base44.asServiceRole.entities.ShieldAgent.create({
        agent_id: request.agent_id,
        name: request.name,
        owner_name: request.owner_name,
        owner_email: request.owner_email,
        purpose: request.purpose,
        systems: request.systems || [],
        financial_limit_usd: request.financial_limit_usd || 0,
        financial_limit_mode: request.financial_limit_mode || "approval_threshold",
        autonomy_level: request.autonomy_level || "standard",
        prohibited_actions: request.prohibited_actions || [],
        data_permissions: request.data_permissions || [],
        is_active: true,
        passport_version: 1,
        review_status: "reviewed",
        runtime_health: "unknown",
        passport_expires_at: request.approval_expires_at || null,
        version_history: [{ version: 1, changed_by: decidedBy, changed_at: now(), summary: `Passport provisioned on approval of ${request.request_uid || id}.` }],
      });
      await base44.asServiceRole.entities.AgentApprovalRequest.update(id, {
        status: "approved",
        decided_by: decidedBy,
        decided_date: now(),
        resulting_agent_record_id: agent.id,
        decision_history: history,
        reasons: [...(request.reasons || []), `Approved by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : ". Passport provisioned into ShieldAgent."}`],
      });
      return Response.json({ ok: true, agent, request });
    }

    // kind === "action"
    const record = await base44.asServiceRole.entities.ActionRecord.get(id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!record) return Response.json({ ok: false, error: "Action not found." }, { status: 404 });

    const refused = selfApprovalError(record.requested_by, null);
    if (refused) return Response.json({ ok: false, error: refused }, { status: 403 });
    if (record.status !== "pending_approval") {
      return Response.json({ ok: false, error: `This action is already ${record.status}. Stale decisions are rejected.` }, { status: 409 });
    }

    const history = [...(record.decision_history || []), {
      actor: decidedBy,
      action: decision === "approve" ? "approved" : "denied",
      reason: reasonText || (decision === "approve" ? "Approved." : "Denied."),
      timestamp: now(),
    }];

    if (decision === "deny") {
      await base44.asServiceRole.entities.ActionRecord.update(id, {
        status: "denied",
        decided_by: decidedBy,
        decided_date: now(),
        decision_history: history,
        reasons: [...(record.reasons || []), `Denied by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : "."}`],
      });
      return Response.json({ ok: true, record });
    }

    if (record.execution_consumed) {
      return Response.json({ ok: false, error: "This approval has already been consumed to execute the action once — it cannot be executed twice." }, { status: 409 });
    }
    if (record.approval_expires_at && new Date(record.approval_expires_at).getTime() - Date.now() < 0) {
      return Response.json({ ok: false, error: "This approval has expired and can no longer be used." }, { status: 409 });
    }

    await base44.asServiceRole.entities.ActionRecord.update(id, {
      status: "approved",
      decided_by: decidedBy,
      decided_date: now(),
      decision_history: history,
      execution_consumed: true,
      executed_at: now(),
      reasons: [...(record.reasons || []), `Approved by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : "."} Action released for a single execution.`],
    });
    return Response.json({ ok: true, record });
  } catch (error) {
    return Response.json({ ok: false, error: error.message || "Decision failed." }, { status: 500 });
  }
}