// base44/shared/riskScore.ts
//
// The one risk-assessment score. Mirrors src/lib/riskTrend.js so the alert that
// fires from the server can never disagree with the number on the dashboard.
//
//   score = inherent passport risk + what the agent attempted in the last 7 days
//
// A score at or above HIGH_RISK_THRESHOLD is the high-risk band.

export const HIGH_RISK_THRESHOLD = 70;
export const MEDIUM_RISK_THRESHOLD = 40;
export const OBSERVATION_WINDOW_DAYS = 7;

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/** What the passport permits, independent of what the agent has done. */
export function inherentRisk(agent) {
  let score = 10;
  const limit = Number(agent.financial_limit_usd) || 0;
  score += clamp(limit / 1000, 0, 25);

  if (agent.autonomy_level === "full") score += 15;
  else if (agent.autonomy_level === "standard") score += 5;
  else if (agent.autonomy_level === "restricted") score -= 5;

  score += clamp(((agent.systems || []).length - 2) * 3, 0, 9);

  if (agent.financial_limit_mode === "hard_cap") score -= 5;
  score -= clamp((agent.prohibited_actions || []).length * 2, 0, 6);

  return clamp(Math.round(score), 0, 100);
}

function observedRisk(actions = []) {
  let score = 0;
  for (const a of actions) {
    if (a.decision === "blocked") score += 10;
    else if (a.status === "denied") score += 6;
    else if (a.status === "pending_approval") score += 4;
  }
  return score;
}

/** 0–100 assessment for one agent, given its actions in the observation window. */
export function riskScore(agent, actions = []) {
  return clamp(Math.round(inherentRisk(agent) + observedRisk(actions)), 0, 100);
}

export function riskBand(score) {
  const n = Number(score) || 0;
  if (n >= HIGH_RISK_THRESHOLD) return "high";
  if (n >= MEDIUM_RISK_THRESHOLD) return "medium";
  return "low";
}

/** Plain-language reasons behind a score, for the owner-facing alert. */
export function riskDrivers(agent, actions = []) {
  const out = [];
  const blocked = actions.filter((a) => a.decision === "blocked").length;
  const denied = actions.filter((a) => a.status === "denied").length;
  const pending = actions.filter((a) => a.status === "pending_approval").length;

  if (blocked) out.push(`${blocked} blocked action(s) in the last ${OBSERVATION_WINDOW_DAYS} days`);
  if (denied) out.push(`${denied} denied request(s)`);
  if (pending) out.push(`${pending} action(s) still awaiting a decision`);

  const limit = Number(agent.financial_limit_usd) || 0;
  if (limit >= 10000) out.push(`High financial ceiling ($${limit.toLocaleString()})`);
  else if (limit > 0) out.push(`Financial ceiling up to $${limit.toLocaleString()}`);

  if (agent.autonomy_level === "full") out.push("Full autonomy with no human oversight");
  if ((agent.systems || []).length >= 3) out.push(`${agent.systems.length}-system reach`);

  if (!out.length) out.push("Inherent passport exposure");
  return out;
}