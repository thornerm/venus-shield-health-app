/**
 * Monthly compliance reporting over ActionRecord data.
 *
 * The month's actions split into exactly three buckets that always sum to the
 * total: successful (allowed and not reported as failed), failed after allow,
 * and flagged (held for approval, blocked, or denied).
 */

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function monthKey(value) {
  const d = new Date(value || 0);
  if (isNaN(d.getTime())) return "unknown";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key) {
  const [year, month] = String(key || "").split("-");
  const name = MONTH_NAMES[Number(month) - 1];
  if (!name || !year) return "Unknown month";
  return `${name} ${year}`;
}

/** Everything governance did not simply let through: held, blocked or denied. */
export function isFlagged(action) {
  if (!action) return false;
  return action.decision === "blocked"
    || action.decision === "approval_required"
    || action.status === "blocked"
    || action.status === "denied";
}

function topCounts(records, pick, limit = 5) {
  const counts = new Map();
  for (const r of records) {
    const name = pick(r);
    if (!name) continue;
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

export function summarizeMonth(actions = []) {
  const flaggedActions = actions.filter(isFlagged);
  const failedActions = actions.filter((a) => !isFlagged(a) && a.execution_outcome === "failed");
  const total = actions.length;
  const successful = total - flaggedActions.length - failedActions.length;

  return {
    total,
    successful,
    failed: failedActions.length,
    flagged: flaggedActions.length,
    blocked: flaggedActions.filter((a) => a.decision === "blocked" || a.status === "blocked").length,
    denied: flaggedActions.filter((a) => a.status === "denied").length,
    held: flaggedActions.filter((a) => a.status === "pending_approval").length,
    confirmed: actions.filter((a) => a.execution_outcome === "succeeded").length,
    awaitingReport: actions.filter((a) => !isFlagged(a) && !a.execution_outcome).length,
    successRate: total ? Math.round((successful / total) * 100) : null,
    agents: new Set(actions.map((a) => a.agent_id).filter(Boolean)).size,
    systems: new Set(actions.map((a) => a.target_system).filter(Boolean)).size,
    topPolicies: topCounts(flaggedActions, (a) => a.policy_matched_name || "No policy matched"),
    topAgents: topCounts(flaggedActions, (a) => a.agent_name || a.agent_id),
    flaggedActions: flaggedActions
      .slice()
      .sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0)),
  };
}

/** One report per calendar month, newest first. */
export function buildMonthlyReports(actions = []) {
  const byMonth = new Map();
  for (const a of actions) {
    const key = monthKey(a.created_date);
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key).push(a);
  }
  return [...byMonth.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, records]) => ({ key, label: monthLabel(key), ...summarizeMonth(records) }));
}