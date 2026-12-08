/**
 * Financial exposure per agent.
 *
 * Only executed actions count as spend: pending, blocked, denied and merely
 * approved actions have not reached a system, so they cannot have spent money.
 * Agents without a limit set (0 or empty) are never flagged.
 */
export function agentSpend(agents, actions) {
  const totals = new Map();
  for (const a of actions) {
    if (a.status !== "executed") continue;
    const amount = Number(a.amount_usd) || 0;
    if (amount <= 0 || !a.agent_id) continue;
    totals.set(a.agent_id, (totals.get(a.agent_id) || 0) + amount);
  }

  const flags = [];
  for (const ag of agents) {
    const limit = Number(ag.financial_limit_usd) || 0;
    if (limit <= 0) continue;
    const spent = totals.get(ag.agent_id) || 0;
    if (spent <= limit) continue;
    flags.push({
      agent: ag,
      limit,
      spent,
      overage: spent - limit,
      pct: Math.round((spent / limit) * 100),
      hardCap: ag.financial_limit_mode === "hard_cap",
    });
  }

  return flags.sort(
    (a, b) => Number(b.hardCap) - Number(a.hardCap) || b.overage - a.overage
  );
}

export function formatUsd(value) {
  return `$${Math.round(Number(value) || 0).toLocaleString()}`;
}