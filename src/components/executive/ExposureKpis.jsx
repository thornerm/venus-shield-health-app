import MetricCard from "@/components/dashboard/MetricCard";
import { TrendPill } from "@/components/dashboard/MetricCard";
import { formatUsd, formatUsdCompact } from "@/lib/exposure";
import { Wallet, ShieldAlert, Clock, TrendingUp } from "lucide-react";

/** Top-line exposure figures for the executive view. */
export default function ExposureKpis({ totals, rows }) {
  const highShare = totals.total > 0 ? Math.round((totals.high / totals.total) * 100) : 0;
  const executedShare = totals.total > 0 ? Math.round((totals.executed / totals.total) * 100) : 0;
  const overLimit = rows.filter((r) => r.utilisation != null && r.utilisation > 100).length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Total authorized exposure"
        value={formatUsdCompact(totals.total)}
        icon={Wallet}
        tone="gold"
        hint={`${totals.agentCount} agents · ${totals.activeCount} active · avg ${formatUsd(totals.average)}`}
      />
      <MetricCard
        label="High-risk exposure"
        value={formatUsdCompact(totals.high)}
        icon={ShieldAlert}
        tone="red"
        trend={<TrendPill tone={highShare >= 50 ? "blocked" : "review"} icon="flat">{highShare}% of total</TrendPill>}
        hint={`medium ${formatUsdCompact(totals.medium)} · low ${formatUsdCompact(totals.low)}`}
      />
      <MetricCard
        label="Pending decision exposure"
        value={formatUsdCompact(totals.pending)}
        icon={Clock}
        tone="amber"
        to="/approval-queue"
        hint="Held for human approval"
      />
      <MetricCard
        label="Executed spend"
        value={formatUsdCompact(totals.executed)}
        icon={TrendingUp}
        tone="green"
        trend={<TrendPill tone={overLimit > 0 ? "blocked" : "allow"} icon="flat">{executedShare}% of ceiling</TrendPill>}
        hint={overLimit > 0 ? `${overLimit} agent${overLimit === 1 ? "" : "s"} over limit` : "All agents within limit"}
      />
    </div>
  );
}