// base44/functions/evaluate-dry-run/entry.ts
// Trial evaluation for the Governance Studio. Runs the SAME shared engine as
// every other verdict path, but writes nothing: no ActionRecord, no autonomy
// ratchet, no owner alert. Policy outcomes can be validated before deployment.
//
//   POST /functions/evaluate-dry-run   (signed-in app user, via the SDK)

import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { evaluateGovernance, rows } from "../../shared/engine.ts";
import { passportMatches, passportCollisionMessage } from "../../shared/passportIdentity.ts";

export default async function (req) {
  try {
    if (req.method !== "POST") return Response.json({ error: "POST only" }, { status: 405 });
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { agent_id, action_type, target_system } = body;
    const amount_usd = Number(body.amount_usd || 0);
    const params = body.params || {};

    if (!agent_id || !action_type || !target_system) {
      return Response.json({ error: "agent_id, action_type and target_system are required." }, { status: 400 });
    }

    const agent = rows(await base44.entities.ShieldAgent.filter({ agent_id }))[0];
    if (!agent) {
      return Response.json({ error: `No governed agent found with id "${agent_id}".` });
    }

    // Check all passports, including those hidden by the caller's read permissions.
    if ((await passportMatches(base44.asServiceRole.entities, agent_id)).length > 1) {
      return Response.json({ error: passportCollisionMessage }, { status: 409 });
    }
    const policies = rows(await base44.entities.ShieldPolicy.filter({ is_active: true }));
    const requester = `${user.full_name || "Unknown user"} <${user.email || ""}>`.trim();
    const action = {
      action_type, target_system, amount_usd, params,
      environment: body.environment || "prod",
      blast_radius_score: body.blast_radius_score,
      reversibility: body.reversibility,
    };

    const result = evaluateGovernance({ agent, policies, action, requester });

    return Response.json({
      trial: true,
      decision: result.decision,
      status: result.status,
      blast_radius_score: result.decision === "blocked" ? 5 : result.blast,
      reversibility: result.decision === "blocked" ? "irreversible" : result.reversibility,
      policyMatches: result.matchedList,
      decisivePolicy: result.decisivePolicy,
      financialLimitMode: result.financialLimitMode,
      reason: result.verdictReason,
      reasons: result.reasons,
      autonomyDowngraded: result.downgrade,
      previousAutonomy: result.prevAuto,
      newAutonomy: result.decision === "blocked" ? result.newAuto : result.prevAuto,
      agent: {
        agent_id: agent.agent_id,
        name: agent.name,
        autonomy_level: agent.autonomy_level,
        financial_limit_usd: agent.financial_limit_usd,
        financial_limit_mode: agent.financial_limit_mode,
        systems: agent.systems || [],
        prohibited_actions: agent.prohibited_actions || [],
      },
    });
  } catch (error) {
    return Response.json({ error: error.message || "Trial evaluation failed." }, { status: 500 });
  }
}