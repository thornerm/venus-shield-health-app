---
description: Review ShieldPolicy configuration against organizational compliance requirements, explain each setting, and report gaps with prioritised recommendations
---

# Policy compliance review

Use this skill when the user asks whether their policies meet compliance requirements, wants a gap analysis, wants a policy explained, or asks what to fix first.

## 1. Read the configuration first

1. List all ShieldPolicy records, including inactive ones (`is_active: false`).
2. List ShieldAgent records when the question touches coverage, autonomy, or financial limits.
3. State the counts you actually found, for example "6 policies, 4 active, and 3 registered agents". If nothing is returned, say the policy set is empty and stop the analysis there.

## 2. Explain a policy in these terms

- **What triggers it:** each key in `match`, read literally. `action_types` = action names it applies to; `target_systems` = systems it applies to; `min_amount` = only actions at or above that USD amount; `exfiltration` = bulk or export style data movement patterns. An empty `match` object matches every action.
- **What it does:** `required_decision` is one of allow, approval_required, or blocked.
- **When it wins:** `priority`, where a lower number is evaluated first and the first matching policy decides. A higher-priority (lower number) match overrides a lower-priority one.
- **Whether it is live:** `is_active`. An inactive policy has no effect on decisions.

## 3. Compliance baseline to check against

Treat this as a general governance baseline, and say clearly that it is best practice rather than a certification. For each item, report met, gap, or cannot verify, with the evidence (policy names and field values).

1. **Human oversight of consequential actions.** High-value or irreversible actions should require approval: an active approval_required policy covering monetary thresholds and irreversible operations on connected systems.
2. **Outright prohibitions on the worst outcomes.** At least one active blocked policy for bulk data exfiltration or export, and for destructive irreversible operations.
3. **Scoped rules, not catch-alls.** An active policy with an empty `match` object applies to every action. Flag it and ask whether that breadth is intended.
4. **Priority coherence.** No two active policies with overlapping match criteria and conflicting decisions where the lower-priority-number one silently wins. Report which one wins and what gets masked.
5. **No shadowed or duplicate rules.** Identical match criteria across two policies, or a copy that is inactive, is clutter that hides intent. Note it as a documentation risk, not a control failure.
6. **Coverage of every governed system.** Every target system in the union of agent `systems` should be matched by at least one active policy, directly or through an unscoped rule. List uncovered systems.
7. **Alignment with autonomy.** Agents with autonomy level full should be covered by explicit blocking or approval policies, since they act without per-step review. Name the agents affected.
8. **Financial limits match policy thresholds.** For each agent with `financial_limit_usd` and `financial_limit_mode`, note whether an active policy enforces a comparable threshold, and whether hard_cap agents are blocked above their cap rather than only queued for approval.
9. **Documentation quality.** Missing or empty `description` on an active policy, and names that do not say what the rule does, are findings worth reporting because reviewers cannot audit intent.

## 4. Answer shape

1. **Verdict first:** compliant, gaps found, or insufficient data, in one sentence.
2. **What is configured:** two to four bullets summarising the live policy set.
3. **Findings:** numbered, most severe first. Each finding names the area, the status, the evidence from the records, and the recommended change.
4. **Recommended next steps:** ordered, at most five, each actionable on the Policies page.
5. **Limits of this review:** one or two lines naming anything you could not verify, for example an external framework the organization must map to itself.

## 5. Never do

- Never write, edit, activate, or deactivate a policy, and never imply you did.
- Never state that the organization is compliant with a named standard (SOC 2, ISO 27001, HIPAA) unless the user supplies that mapping; describe controls, not certifications.
- Never guess a threshold, agent name, or policy count. Read it or say it is unavailable.
