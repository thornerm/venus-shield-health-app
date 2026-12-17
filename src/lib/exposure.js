import { riskForAgent } from "@/lib/governance";

/**
 * Financial exposure across the agent fleet.
 *
 * Exposure is each agent's authorized spend ceiling (its financial limit), not
 * what it has spent. Spend and pending amounts are shown alongside so an
 * executive can see the ceiling, the usage against it, and what is still
 * waiting on a decision.
 */

export const RISK_LEVELS = [
  { key: "high", label: "High risk" },
  { key: "medium", label: "Medium risk" },
  { key: "low", label: "Low risk" },
];

export function formatUsd(value) {
  const n = Number(value) || 0;
  return `$${Math.round(n).toLocaleString()}`;
}

export function formatUsdCompact(value) {
  const n = Math.abs(Number(value) || 0);
  const sign = Number(value) < 0 ? "-" : "";
  if (n >= 1000000) return `${sign}$${(n / 1000000).toFixed(n >= 10000000 ? 0 : 1)}M`;
  if (n >= 1000) return `${sign}$${Math.round(n / 1000)}K`;
  return `${sign}$${Math.round(n)}`;
}

/** One row per registered agent, with its ceiling, risk level, spend and pending exposure. */
export function agentExposureRows(agents = [], actions = []) {
  const executed = new Map();
  const pending = new Map();
  for (const a of actions) {
    const amount = Number(a.amount_usd) || 0;
    if (amount <= 0 || !a.agent_id) continue;
    if (a.status === "executed") executed.set(a.agent_id, (executed.get(a.agent_id) || 0) + amount);
    if (a.status === "pending_approval") pending.set(a.agent_id, (pending.get(a.agent_id) || 0) + amount);
  }

  return agents.map((ag) => {
    const limit = Number(ag.financial_limit_usd) || 0;
    const spent = executed.get(ag.agent_id) || 0;
    return {
      id: ag.id,
      agent_id: ag.agent_id,
      name: ag.name || ag.agent_id,
      created_date: ag.created_date,
      limit,
      mode: ag.financial_limit_mode || "approval_threshold",
      is_active: ag.is_active !== false,
      risk: riskForAgent(ag, actions).level,
      executed: spent,
      pending: pending.get(ag.agent_id) || 0,
      utilisation: limit > 0 ? Math.round((spent / limit) * 100) : null,
    };
  });
}

export function exposureTotals(rows = []) {
  const sum = (list, key) => list.reduce((n, r) => n + (Number(r[key]) || 0), 0);
  const total = sum(rows, "limit");
  return {
    total,
    high: sum(rows.filter((r) => r.risk === "high"), "limit"),
    medium: sum(rows.filter((r) => r.risk === "medium"), "limit"),
    low: sum(rows.filter((r) => r.risk === "low"), "limit"),
    pending: sum(rows, "pending"),
    executed: sum(rows, "executed"),
    activeCount: rows.filter((r) => r.is_active).length,
    agentCount: rows.length,
    average: rows.length ? Math.round(total / rows.length) : 0,
  };
}

export function exposureByRisk(rows = []) {
  return RISK_LEVELS.map((level) => {
    const group = rows.filter((r) => r.risk === level.key);
    return {
      ...level,
      exposure: group.reduce((n, r) => n + r.limit, 0),
      agents: group.length,
      pending: group.reduce((n, r) => n + r.pending, 0),
    };
  });
}

const monthLabel = (d) => d.toLocaleDateString(undefined, { month: "short" });
const weekLabel = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

/**
 * Exposure over time. Each bucket reports the cumulative authorized ceiling of
 * the agents that existed by the end of that period, and the cumulative spend
 * they had executed by then — the gap is the headroom left.
 */
export function exposureTrend(agents = [], actions = [], { months = 6, groupBy = "month" } = {}) {
  const now = new Date();
  const buckets = [];

  if (groupBy === "week") {
    const weeks = Math.max(4, Math.round((months * 30) / 7));
    for (let i = weeks - 1; i >= 0; i--) {
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      end.setDate(end.getDate() - i * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      buckets.push({ start, end });
    }
  } else {
    for (let i = months - 1; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
      buckets.push({ start, end });
    }
  }

  const executed = actions.filter((a) => a.status === "executed");
  const created = (record) => new Date(record.created_date || 0).getTime();

  return buckets.map(({ start, end }) => {
    const endMs = end.getTime();
    return {
      label: groupBy === "week" ? weekLabel(start) : monthLabel(start),
      authorized: agents.filter((ag) => created(ag) <= endMs).reduce((n, ag) => n + (Number(ag.financial_limit_usd) || 0), 0),
      spend: executed.filter((a) => created(a) <= endMs).reduce((n, a) => n + (Number(a.amount_usd) || 0), 0),
    };
  });
}