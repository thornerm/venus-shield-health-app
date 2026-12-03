import { ShieldCheck } from "lucide-react";
import { VerdictBadge } from "@/components/VerdictBadge";

const MATCH_LABELS = {
  action_types: "actions",
  target_systems: "targets",
  min_amount: "min $",
  exfiltration: "exfiltration",
};

function describe(match) {
  const m = match || {};
  const parts = [];
  if (Array.isArray(m.action_types) && m.action_types.length) parts.push(`${MATCH_LABELS.action_types}: ${m.action_types.join(", ")}`);
  if (Array.isArray(m.target_systems) && m.target_systems.length) parts.push(`${MATCH_LABELS.target_systems}: ${m.target_systems.join(", ")}`);
  if (m.min_amount != null && m.min_amount !== "") parts.push(`${MATCH_LABELS.min_amount}${Number(m.min_amount).toLocaleString()}`);
  if (m.exfiltration === true) parts.push(MATCH_LABELS.exfiltration);
  return parts.join(" · ") || "no criteria — never matches";
}

/** The live rule set a trial is measured against. */
export default function ActiveRulesPanel({ policies }) {
  if (!policies.length) {
    return <div className="py-8 text-center text-sm text-muted-foreground">No active policies. Passport rules alone govern verdicts.</div>;
  }

  return (
    <ul className="divide-y divide-border">
      {policies.map((p) => (
        <li key={p.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="text-[13px] font-medium text-foreground">{p.name}</span>
            </div>
            <div className="mt-0.5 font-mono text-[11px] leading-relaxed text-muted-foreground">{describe(p.match)}</div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <VerdictBadge decision={p.required_decision} />
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">priority {p.priority}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}