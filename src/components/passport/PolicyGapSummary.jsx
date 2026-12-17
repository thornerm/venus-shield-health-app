import { ShieldAlert } from "lucide-react";

const SEVERITY = {
  high: { label: "Conflict", className: "border-blocked/40 bg-blocked/10 text-blocked" },
  medium: { label: "Gap", className: "border-review/40 bg-review/10 text-review" },
};

/**
 * Full policy-gap summary for a passport modification request. Shown above the
 * decision controls so the approver sees the conflicts before signing off.
 */
export default function PolicyGapSummary({ conflicts }) {
  if (!conflicts?.length) return null;

  return (
    <section className="rounded-xl border border-blocked/30 bg-blocked/5 p-4">
      <div className="mb-2 flex items-center gap-1.5 vs-eyebrow text-blocked">
        <ShieldAlert className="h-3.5 w-3.5" />
        Policy Review ({conflicts.length})
      </div>
      <p className="mb-2.5 text-xs leading-relaxed text-muted-foreground">
        Detected against active policies for the boundaries this request proposes. Review them before recording a decision.
      </p>
      <ul className="space-y-2">
        {conflicts.map((c) => {
          const sev = SEVERITY[c.severity] || SEVERITY.medium;
          return (
            <li key={c.id} className="rounded-lg border border-border bg-background/40 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${sev.className}`}>
                  {sev.label}
                </span>
                <span className="text-sm font-medium text-foreground">{c.title}</span>
                {c.policy_priority != null && (
                  <span className="text-[10px] text-muted-foreground">priority {c.policy_priority}</span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.message}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}