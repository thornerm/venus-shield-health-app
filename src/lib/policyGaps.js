/**
 * Passport modification policy-gap detection.
 *
 * A modification request is compared against the ACTIVE policies that govern the
 * boundaries it proposes. Two kinds of gap are reported:
 *   - conflict: an active policy the proposed passport would breach, or one that
 *     mandates human approval where the request claims none;
 *   - coverage: a requested system no active policy names.
 *
 * Read-only and deterministic — it never writes a record and never changes a
 * decision. The approver still decides; this only surfaces the gap first.
 */

const lower = (v) => String(v ?? "").trim().toLowerCase();
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const policyTargets = (policy) =>
  (policy?.match?.target_systems || []).map(lower).filter(Boolean);

/** A policy with no target systems applies to every system. */
const inScope = (policy, systems) => {
  const targets = policyTargets(policy);
  return targets.length === 0 || targets.some((t) => systems.includes(t));
};

export function detectPolicyConflicts(request, policies = []) {
  if (!request || request.request_type !== "modified_passport") return [];

  const active = (policies || []).filter((p) => p && p.is_active !== false);
  const systems = (request.systems || []).map(lower).filter(Boolean);
  const limit = num(request.financial_limit_usd) ?? 0;
  const autonomy = lower(request.autonomy_level);
  const gaps = [];
  const seen = new Set();

  const push = (type, severity, title, message, priority = null) => {
    // Duplicate policy records must not repeat the same finding.
    const id = `${type}|${title}|${message}`;
    if (seen.has(id)) return;
    seen.add(id);
    gaps.push({ id, type, severity, title, message, policy_priority: priority });
  };

  active.forEach((policy) => {
    const decision = policy.required_decision;
    const match = policy.match || {};
    const targets = policyTargets(policy);
    const title = policy.name || "Unnamed policy";
    const priority = policy.priority ?? 10;

    // 1. A policy that blocks a system outright while the request grants it.
    if (decision === "blocked") {
      const hit = targets.filter((t) => systems.includes(t));
      if (hit.length) {
        push(
          "blocked_system",
          "high",
          title,
          `Blocks actions against ${hit.join(", ")}, but this request authorizes ${hit.length > 1 ? "those systems" : "that system"}.`,
          priority
        );
      }
    }

    // 2. A blocking amount ceiling the requested financial limit can reach.
    const minAmount = num(match.min_amount);
    if (decision === "blocked" && minAmount != null && minAmount > 0 && limit >= minAmount && inScope(policy, systems)) {
      push(
        "blocked_amount",
        "high",
        title,
        `Blocks any amount of $${minAmount.toLocaleString()} or more, but the requested financial limit is $${limit.toLocaleString()}, which reaches that ceiling.`,
        priority
      );
    }

    // 3. A policy that requires human approval where the request claims none.
    if (decision === "approval_required" && autonomy === "full" && inScope(policy, systems)) {
      push(
        "autonomy_vs_approval",
        "medium",
        title,
        "Requires human approval in this scope, but the request sets full autonomy, which removes that checkpoint.",
        priority
      );
    }

    // 4. A bulk-export block against a system the request authorizes.
    if (match.exfiltration === true && decision === "blocked") {
      const hit = targets.filter((t) => systems.includes(t));
      if (hit.length) {
        push(
          "exfiltration",
          "high",
          title,
          `Blocks bulk data export from ${hit.join(", ")}, and this request grants that access.`,
          priority
        );
      }
    }
  });

  // 5. Coverage — a requested system no active policy names.
  const named = new Set(active.flatMap(policyTargets));
  const uncovered = systems.filter((s) => !named.has(s));
  if (uncovered.length) {
    const catchAll = active.some((p) => policyTargets(p).length === 0);
    push(
      "coverage",
      catchAll ? "medium" : "high",
      "Policy coverage",
      catchAll
        ? `No active policy names ${uncovered.join(", ")}. This boundary is covered only by policies that apply to every system.`
        : `No active policy governs ${uncovered.join(", ")}.`
    );
  }

  return gaps.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "high" ? -1 : 1;
    return (a.policy_priority ?? 99) - (b.policy_priority ?? 99);
  });
}