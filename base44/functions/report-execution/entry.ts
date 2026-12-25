// base44/functions/report-execution/entry.ts
// Called by an agent runtime AFTER it performs an action, so the outcome lands on
// the ActionRecord that authorised it. The verdict is written when the action is
// evaluated; this closes the loop with what actually happened.
//
//   POST https://<app-domain>/functions/report-execution
//   Authorization: Bearer <agent api key>
//   { evaluation_id, outcome: "succeeded" | "failed", detail? }
//
// A key is bound to one agent and may only report on that agent's evaluations.

import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { evaluateKeyAuthorization, hashApiKey, rows, now } from "../../shared/engine.ts";
import { passportMatches, passportCollisionMessage } from "../../shared/passportIdentity.ts";

const json = (body, status = 200) => Response.json(body, { status });
const OUTCOMES = ["succeeded", "failed"];

export default async function (req) {
  try {
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;

    // 1. Authenticate the agent key, exactly as runtime enforcement does.
    const auth = req.headers.get("authorization") || "";
    const rawKey = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (!rawKey) return json({ error: "Missing Authorization: Bearer <agent api key>" }, 401);

    const key = rows(await db.AgentApiKey.filter({ key_hash: await hashApiKey(rawKey) }))[0];
    const authz = evaluateKeyAuthorization(key);
    if (!authz.authorized) return json({ error: authz.error }, authz.status);

    const body = await req.json().catch(() => null);
    if (!body) return json({ error: "Body must be JSON" }, 400);

    const evaluationId = typeof body.evaluation_id === "string" ? body.evaluation_id : "";
    const outcome = body.outcome;
    const detail = String(body.detail || "").slice(0, 2000);
    if (!evaluationId) return json({ error: "evaluation_id is required" }, 400);
    if (!OUTCOMES.includes(outcome)) return json({ error: 'outcome must be "succeeded" or "failed"' }, 400);

    const record = await db.ActionRecord.get(evaluationId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!record) return json({ error: "Evaluation not found" }, 404);
    if (record.agent_id !== key.agent_id) return json({ error: "Forbidden" }, 403);
    if ((await passportMatches(db, key.agent_id)).length > 1) return json({ error: passportCollisionMessage }, 409);

    // 2. Only an action that was released for execution may report an outcome.
    if (record.decision === "blocked" || record.status === "blocked") {
      return json({ error: "This action was blocked and was never released for execution." }, 409);
    }
    if (record.status === "pending_approval") {
      return json({ error: "This action is still awaiting approval." }, 409);
    }
    if (record.status === "denied") {
      return json({ error: "This action was denied and was never released for execution." }, 409);
    }

    // One outcome per action: a repeated report is answered, never duplicated.
    if (OUTCOMES.includes(record.execution_outcome)) {
      return json({ logged: false, already_logged: true, evaluation_id: record.id, outcome: record.execution_outcome, executed_at: record.executed_at || null });
    }

    const executedAt = now();
    const actor = `agent:${key.agent_id}`;
    const summary = outcome === "succeeded"
      ? `Execution confirmed by ${actor} on ${executedAt}${detail ? `: ${detail}` : "."}`
      : `Execution FAILED for ${actor} on ${executedAt}${detail ? `: ${detail}` : "."}`;

    await db.ActionRecord.update(record.id, {
      execution_outcome: outcome,
      executed_at: executedAt,
      status: "executed",
      decision_history: [
        ...(record.decision_history || []),
        { actor, action: outcome === "succeeded" ? "executed" : "execution_failed", reason: detail || null, timestamp: executedAt },
      ],
      reasons: [...(record.reasons || []), summary],
    });

    await db.AgentApiKey.update(key.id, { last_used_at: executedAt });

    return json({ logged: true, evaluation_id: record.id, outcome, executed_at: executedAt, status: "executed" });
  } catch (error) {
    return json({ error: error.message || "Execution report failed." }, 500);
  }
}