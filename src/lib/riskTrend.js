/**
 * Risk assessment scoring over time.
 *
 * Every active agent gets a 0–100 score made of two parts:
 *   • inherent risk — what the passport itself permits (ceiling, autonomy, reach)
 *   • observed risk — what the agent actually attempted in the trailing window
 *     (blocked actions, denied requests, actions still awaiting a decision)
 *
 * The score is recomputed for each day of the range, so the chart shows how
 * posture moves rather than one static number.
 */

const DAY = 24 * 60 * 60 * 1000;

export const RISK_BANDS = [
  { key: "high", label: "High", min: 70 },
  { key: "medium", label: "Medium", min: 40 },
  { key: "low", label: "Low", min: 0 },
];

export const HIGH_BAND = 70;
export const MEDIUM_BAND = 40;

export const SERIES_COLORS = ["#D4AF37", "#3B82F6", "#10B981", "#F59E0B", "#A855F7", "#F472B6"];

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function riskBand(score) {
  const n = Number(score) || 0;
  return (RISK_BANDS.find((b) => n >= b.min) || RISK_BANDS[RISK_BANDS.length - 1]).key;
}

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

function observedRisk(actions) {
  let score = 0;
  for (const a of actions) {
    if (a.decision === "blocked") score += 10;
    else if (a.status === "denied") score += 6;
    else if (a.status === "pending_approval") score += 4;
  }
  return score;
}

const stamp = (record) => new Date(record.created_date || 0).getTime();

/** One point per day: every active agent's score for that day. */
export function agentRiskTrend(agents = [], actions = [], { days = 30, windowDays = 7 } = {}) {
  const active = agents.filter((a) => a.is_active !== false);
  const inherent = new Map(active.map((a) => [a.agent_id, inherentRisk(a)]));

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  const points = [];
  for (let i = days - 1; i >= 0; i--) {
    const dayEnd = new Date(end.getTime() - i * DAY);
    const dayStart = new Date(dayEnd.getTime() - (windowDays - 1) * DAY);
    dayStart.setHours(0, 0, 0, 0);
    const startMs = dayStart.getTime();
    const endMs = dayEnd.getTime();

    const point = {
      date: dayEnd.toISOString().slice(0, 10),
      label: dayEnd.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    };

    for (const ag of active) {
      const recent = actions.filter((a) => {
        if (a.agent_id !== ag.agent_id) return false;
        const t = stamp(a);
        return t >= startMs && t <= endMs;
      });
      point[ag.agent_id] = clamp(Math.round((inherent.get(ag.agent_id) || 0) + observedRisk(recent)), 0, 100);
    }

    points.push(point);
  }

  return { active, points };
}