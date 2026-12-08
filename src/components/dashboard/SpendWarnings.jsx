import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { agentSpend, formatUsd } from "@/lib/spend";

/**
 * Flags agents whose executed action activity has passed their own
 * financial_limit_usd. A hard_cap breach is a control failure; an
 * approval_threshold breach means spend kept flowing past the review point.
 */
export default function SpendWarnings({ agents, actions, loading }) {
  const flags = useMemo(() => agentSpend(agents, actions), [agents, actions]);
  const limited = useMemo(
    () => agents.filter((ag) => (Number(ag.financial_limit_usd) || 0) > 0).length,
    [agents]
  );

  if (loading) {
    return <Skeleton className="h-[76px] w-full rounded-xl" />;
  }

  if (flags.length === 0) {
    return (
      <div className="vs-card flex items-start gap-3 border-allow/25 bg-allow/[0.06] px-4 py-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-allow" />
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-foreground">All agents within their financial limits</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {limited === 0
              ? "No agent has a financial limit set, so there is nothing to measure spend against."
              : `Executed action spend is below the set limit for all ${limited} agent${limited === 1 ? "" : "s"} with a limit.`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="vs-card border-blocked/40 bg-blocked/[0.07]">
      <div className="flex items-start gap-3 border-b border-blocked/25 px-4 py-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-blocked" />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-foreground">
            {flags.length} agent{flags.length === 1 ? "" : "s"} over their financial limit
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Executed action spend has passed the passport's own limit. Review the passport or raise the limit deliberately.
          </p>
        </div>
      </div>

      <ul className="divide-y divide-blocked/15">
        {flags.map((f) => (
          <li key={f.agent.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <Link
                to={`/passports/${f.agent.id}`}
                className="truncate text-[13px] font-medium text-foreground hover:text-primary hover:underline"
              >
                {f.agent.name}
              </Link>
              <div className="text-[11px] text-muted-foreground">{f.agent.agent_id}</div>
            </div>

            <span
              className={cn(
                "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                f.hardCap
                  ? "border-blocked/40 bg-blocked/15 text-blocked"
                  : "border-review/40 bg-review/15 text-review"
              )}
            >
              {f.hardCap ? "Hard cap breached" : "Above approval threshold"}
            </span>

            <div className="shrink-0 text-right">
              <div className="text-[13px] font-semibold tabular-nums text-foreground">
                {formatUsd(f.spent)}
                <span className="font-normal text-muted-foreground"> of {formatUsd(f.limit)}</span>
              </div>
              <div className="text-[11px] tabular-nums text-blocked">
                {formatUsd(f.overage)} over · {f.pct}% of limit
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}