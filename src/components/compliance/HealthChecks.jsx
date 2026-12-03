import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

const ICON = {
  pass: { Icon: CheckCircle2, cls: "text-allow" },
  warn: { Icon: AlertTriangle, cls: "text-review" },
  fail: { Icon: XCircle, cls: "text-blocked" },
};

function verdict(score) {
  if (score >= 80) return { label: "Healthy", cls: "text-allow" };
  if (score >= 50) return { label: "Needs attention", cls: "text-review" };
  return { label: "At risk", cls: "text-blocked" };
}

/** Security posture checks plus the derived health score. */
export default function HealthChecks({ checks, score }) {
  const state = verdict(score);
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-end justify-between">
          <div>
            <div className="vs-eyebrow">Security health</div>
            <div className={`mt-1 font-heading text-[32px] font-bold leading-none tabular-nums ${state.cls}`}>{score}%</div>
          </div>
          <span className={`text-xs font-semibold uppercase tracking-wider ${state.cls}`}>{state.label}</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full ${score >= 80 ? "bg-allow" : score >= 50 ? "bg-review" : "bg-blocked"}`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      <ul className="divide-y divide-border">
        {checks.map((check) => {
          const { Icon, cls } = ICON[check.status];
          return (
            <li key={check.label} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cls}`} />
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-foreground">{check.label}</div>
                <div className="text-xs leading-relaxed text-muted-foreground">{check.detail}</div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}