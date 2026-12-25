// base44/functions/decide/entry.ts
// The one server-side path for governance decisions.
//
// These decisions used to be plain entity writes from the browser, which meant
// the approval invariants (no self-approval, pending-only, not expired, single
// execution) lived in client code and could be skipped by calling the entity API
// directly. Every invariant is now re-checked here, on the server, against the
// record as stored, before anything is written.
//
//   POST /functions/decide   (signed-in governance admin, via the SDK)
//   { kind: "agent_request" | "action", decision: "approve" | "deny", id, reason }

import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { rows, now } from "../../shared/engine.ts";
import { passportMatches, passportCollisionMessage } from "../../shared/passportIdentity.ts";

/** Same attribution format the console writes: "Name <email>". */
function displayName(user) {
  const name = user.full_name || "Unknown user";
  return user.email ? `${name} <${user.email}>` : name;
}

/**
 * Separation of duties: nobody approves their own request or their own agent.
 *
 * The requester is the record's server-set creator (`created_by_id`), never the
 * client-supplied requested_by/owner_email strings, which anyone can forge. The
 * requester string is still compared when the app itself wrote it (runtime
 * action records), and owner checks run against the agent record.
 */
function selfApprovalError(user, { createdById, requester, ownerEmail } = {}) {
  if (createdById && createdById === user.id) {
    return "Self-approval is not permitted: you requested this action, so you cannot approve it.";
  }
  if (requester && displayName(user) === requester) {
    return "Self-approval is not permitted: you requested this action, so you cannot approve it.";
  }
  if (ownerEmail && user.email && String(ownerEmail).toLowerCase() === String(user.email).toLowerCase()) {
    return "Self-approval is not permitted: you are the owner of this agent, so you cannot approve its request.";
  }
  return null;
}

/**
 * Approval expirations come from the request, so they are only honored inside a
 * sane window: a past date is meaningless and a distant one would mint a
 * long-lived passport, so anything beyond 30 days is clamped.
 */
const APPROVAL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
function sanitizeApprovalExpiry(value) {
  const parsed = Date.parse(String(value ?? ""));
  if (!Number.isFinite(parsed) || parsed <= Date.now()) return null;
  return new Date(Math.min(parsed, Date.now() + APPROVAL_WINDOW_MS)).toISOString();
}

const deny = (error, status = 200) => Response.json({ ok: false, error }, { status });

export default async function (req) {
  try {
    if (req.method !== "POST") return deny("POST only", 405);

    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return deny("Unauthorized", 401);
    if (user.role !== "admin") return deny("Only a governance admin can approve or deny.", 403);

    const body = await req.json().catch(() => ({}));
    const kind = body?.kind;
    const decision = body?.decision;
    const id = typeof body?.id === "string" ? body.id : "";
    const reasonText = String(body?.reason || "").slice(0, 2000);

    if (kind !== "agent_request" && kind !== "action") return deny("kind must be agent_request or action.", 400);
    if (decision !== "approve" && decision !== "deny") return deny("decision must be approve or deny.", 400);
    if (!id || id.length > 128) return deny("id is required.", 400);

    // Admin verified above; the record-level invariants are checked below before
    // any write, which is why the writes can run as the app itself.
    const db = base44.asServiceRole.entities;
    const decidedBy = displayName(user);

    if (kind === "agent_request") {
      const request = await db.AgentApprovalRequest.get(id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!request) return deny("Request not found.", 404);

      // Only the server-set creator is trusted here; the request's owner_email
      // and requested_by are display text the submitter controls.
      const selfErr = selfApprovalError(user, { createdById: request.created_by_id });
      if (selfErr) return deny(selfErr, 403);
      if (request.status !== "pending") return deny(`This request is already ${request.status}. Stale decisions are rejected.`);

      // Record only the decision written here. A pending request cannot carry a
      // legitimate prior decision, so any entries it does hold came from the
      // submitter and must not survive into the audit trail.
      const history = [
        {
          actor: decidedBy,
          action: decision === "approve" ? "approved" : "denied",
          reason: reasonText || (decision === "approve" ? "Approved." : "Denied."),
          timestamp: now(),
        },
      ];

      if (decision === "deny") {
        await db.AgentApprovalRequest.update(id, {
          status: "denied",
          decided_by: decidedBy,
          decided_date: now(),
          decision_history: history,
          reasons: [...(request.reasons || []), `Denied by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : ". Passport not provisioned."}`],
        });
        return Response.json({ ok: true, request });
      }

      if (request.request_type === "modified_passport") {
        const matches = await passportMatches(db, request.agent_id);
        if (matches.length > 1) return deny(`Multiple passports use agent ID ${request.agent_id}. Resolve the duplicate passports before approving this modification.`, 409);
        const existing = matches[0];
        if (!existing) return deny(`The agent passport for ${request.agent_id} could not be found. Restore the original passport before approving, or deny this request and submit a new registration.`, 404);

        // Who actually filed this request, resolved from the record's server-set
        // creator. The owner_email/requested_by on the request are display text,
        // so they cannot authorize a passport change.
        const requesterUser = request.created_by_id
          ? await db.User.get(request.created_by_id).catch((e) => (e.status === 404 || e.status === 403 ? null : Promise.reject(e)))
          : null;
        const isAgentCreator = !!request.created_by_id && existing.created_by_id === request.created_by_id;
        if (!isAgentCreator && requesterUser?.role !== "admin") {
          return deny("This modification request was not submitted by an admin or the agent's creator, so it cannot be approved.", 403);
        }
        // The agent's owner may not approve a change to their own passport.
        const ownerSelfErr = selfApprovalError(user, { ownerEmail: existing.owner_email });
        if (ownerSelfErr) return deny(ownerSelfErr, 403);
        const newVersion = (existing.passport_version || 1) + 1;
        const agent = await db.ShieldAgent.update(existing.id, {
          systems: request.systems || [],
          financial_limit_usd: request.financial_limit_usd || 0,
          financial_limit_mode: request.financial_limit_mode || "approval_threshold",
          autonomy_level: request.autonomy_level || existing.autonomy_level,
          prohibited_actions: request.prohibited_actions || [],
          data_permissions: request.data_permissions || [],
          passport_version: newVersion,
          version_history: [
            ...(existing.version_history || []),
            { version: newVersion, changed_by: decidedBy, changed_at: now(), summary: `Passport modified on approval of ${request.request_uid || id}.` },
          ],
        });
        await db.AgentApprovalRequest.update(id, {
          status: "approved",
          decided_by: decidedBy,
          decided_date: now(),
          resulting_agent_record_id: existing.id,
          decision_history: history,
          reasons: [...(request.reasons || []), `Approved by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : ". Passport updated."}`],
        });
        return Response.json({ ok: true, agent, request });
      }

      if ((await passportMatches(db, request.agent_id)).length > 0) {
        return deny(`A passport already uses agent ID ${request.agent_id}. Choose a different ID before approving.`, 409);
      }
      const agent = await db.ShieldAgent.create({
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
        passport_expires_at: sanitizeApprovalExpiry(request.approval_expires_at),
        version_history: [
          { version: 1, changed_by: decidedBy, changed_at: now(), summary: `Passport provisioned on approval of ${request.request_uid || id}.` },
        ],
      });
      await db.AgentApprovalRequest.update(id, {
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
    const record = await db.ActionRecord.get(id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!record) return deny("Action record not found.", 404);

    const selfErr = selfApprovalError(user, { createdById: record.created_by_id, requester: record.requested_by });
    if (selfErr) return deny(selfErr, 403);
    if (record.status !== "pending_approval") return deny(`This action is already ${record.status}. Stale decisions are rejected.`);

    const history = [
      ...(record.decision_history || []),
      {
        actor: decidedBy,
        action: decision === "approve" ? "approved" : "denied",
        reason: reasonText || (decision === "approve" ? "Approved." : "Denied."),
        timestamp: now(),
      },
    ];

    if (decision === "approve") {
      if ((await passportMatches(db, record.agent_id)).length > 1) return deny(passportCollisionMessage, 409);
      if (record.execution_consumed) {
        return deny("This approval has already been consumed to execute the action once - it cannot be executed twice.");
      }
      const expiresAt = record.approval_expires_at ? new Date(record.approval_expires_at).getTime() : null;
      if (expiresAt !== null && Number.isFinite(expiresAt) && expiresAt - Date.now() < 0) {
        return deny("This approval has expired and can no longer be used.");
      }
      await db.ActionRecord.update(id, {
        status: "approved",
        decided_by: decidedBy,
        decided_date: now(),
        decision_history: history,
        execution_consumed: true,
        executed_at: now(),
        reasons: [...(record.reasons || []), `Approved by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : "."} Action released for a single execution.`],
      });
      return Response.json({ ok: true });
    }

    await db.ActionRecord.update(id, {
      status: "denied",
      decided_by: decidedBy,
      decided_date: now(),
      decision_history: history,
      reasons: [...(record.reasons || []), `Denied by ${decidedBy} on ${now()}${reasonText ? ": " + reasonText : "."}`],
    });
    return Response.json({ ok: true });
  } catch (error) {
    return deny(error.message || "Decision failed.", 500);
  }
}