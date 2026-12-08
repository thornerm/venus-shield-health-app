---
description: Configure a new ShieldAgent passport step by step, validate it, create the record once confirmed, and map the security policies that will govern it
---

# Configuring a new agent

Use this skill whenever the user wants to register, configure, or set up a new AI agent, or asks which policies would apply to one.

## 1. Collect the passport fields

Ask for these one or two at a time, in this order. Keep the conversation short.

Required:
- **name** — the agent's display name, specific enough to identify it ("Refund Triage Agent", not "Agent 2").
- **agent_id** — the stable runtime identifier. If the user has none, propose `AGT-` plus four digits and confirm it is unused against existing ShieldAgent records.
- **owner_name** and **owner_email** — the accountable human. Never guess the email; ask for it.
- **purpose** — one or two sentences on what the agent does and why. Push back on vague purposes ("helps with stuff") because the passport is the audit artefact.
- **systems** — the connected systems it will act on (for example billing, crm, email). Use the names already used by other agents and policies in this app.
- **autonomy_level** — full, standard, or restricted. Recommend with these rules:
  - `restricted` for anything touching payments, production data, or an unreviewed agent. Every action is reviewed.
  - `standard` is the default for a scoped, reversible workload: routine actions proceed, sensitive ones route to approval.
  - `full` only for low-risk, reversible, tightly scoped work. Say plainly that full autonomy means no per-action human check.

Optional, ask only if relevant:
- **financial_limit_usd** plus **financial_limit_mode**: `approval_threshold` (spend above the amount needs a human) or `hard_cap` (spend above the amount is never allowed). Ask which they mean; do not assume.
- **prohibited_actions** and **data_permissions** — concrete action or data names, not categories.
- **passport_expires_at** — recommend a review date for production agents.
- Whether to activate immediately or hold for review.

## 2. Validate before creating

1. List existing ShieldAgent records and check the name and agent_id are not already taken.
2. Confirm the owner email is a valid address and at least one system is listed.
3. Confirm the purpose is specific.
4. If autonomy is `full`, confirm the user accepts that no per-action approval will occur.
5. Show the complete configuration back as a short bullet list and ask for explicit confirmation.

## 3. Create the record

Create one ShieldAgent record with the confirmed fields plus:
- `passport_version: 1`
- `review_status: "pending_review"` unless the user has just confirmed it is reviewed
- `is_active` set to what the user chose; if they did not choose, leave the record inactive and tell them to activate it from the passport page after review
- a `version_history` entry: version 1, `changed_by` the owner name, `changed_at` now, summary "Initial passport created", snapshot of the configuration

Never create more than one record for the same request, and never create a record the user has not confirmed.

## 4. Map the security policies

1. Read every active ShieldPolicy, sorted by priority ascending (lower number is evaluated first).
2. For each active policy, state whether it will govern this agent and why: which of the agent's systems or expected actions its `match` criteria cover, and what decision it produces. An empty `match` object covers every action, so it applies to every agent.
3. Then check coverage for this specific agent:
   - Is there a blocking rule for bulk data movement or export that touches its systems?
   - Is there an approval rule for monetary actions, and does it line up with the agent's financial limit and mode?
   - Is every one of its systems named by at least one active rule?
   - Does its autonomy level sit comfortably with the rules in place? Full autonomy with no blocking rule is a gap.
4. Report inactive policies that look relevant, saying clearly that they are inactive and do not currently apply.
5. For each gap, draft the missing rule as name, description, match criteria, required decision and priority, and tell the user to add it on the Policies page. You cannot create or change policies.

## 5. Answer shape

1. Confirmation: what was created, its agent id, and the passport path `/passports/<record id>`.
2. Policies that apply: short bullets, each naming the policy and the decision it enforces.
3. Gaps: short bullets, most serious first, each with the drafted rule and where to add it.
4. Next steps: at most three, actionable.

## 6. Never do

- Never create, edit, activate, or deactivate a ShieldPolicy record.
- Never claim an agent is governed by a policy that is inactive or that you did not read.
- Never invent systems, thresholds, emails, or ids.
- Never state that the configuration satisfies a named standard (SOC 2, ISO 27001, HIPAA); describe controls and gaps instead.
