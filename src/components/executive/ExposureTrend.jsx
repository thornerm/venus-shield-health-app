import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import Panel from "@/components/Panel";
import { CHART } from "@/lib/chartTheme";
import { formatUsd, formatUsdCompact, exposureTrend } from "@/lib/exposure";
import { TrendingUp } from "lucide-react";

const RANGES = [
  { value: 3, label: "3M" },
  { value: 6, label: "6M" },
  { value: 12, label: "12M" },
];

const GROUPS = [
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
];

const SERIES = [
  { key: "authorized", label: "Authorized exposure", color: "#D4AF37" },
  { key: "spend", label: "Executed spend", color: "#10B981" },
];

/** Cumulative authorized exposure against cumulative executed spend over time. */
export default function ExposureTrend({ agents, actions }) {
  const [months, setMonths] = useState(6);
  const [groupBy, setGroupBy] = useState("month");

  const data = useMemo(() => exposureTrend(agents, actions, { months, groupBy }), [agents, actions, months, groupBy]);
  const first = data[0];
  const last = data[data.length - 1];
  const delta = last && first ? last.authorized - first.authorized : 0;

  return (
    <Panel
      title="Exposure Over Time"
      description="Cumulative authorized ceiling of the fleet against cumulative executed spend. The gap between them is the remaining headroom."
      icon={TrendingUp}
      contentClassName="p-3 sm:p-4"
    >
      <div className="mb-2 flex flex-wrap items-center justify-end gap-1.5">
        {GROUPS.map((g) => (
          <Button
            key={g.value}
            size="sm"
            variant={groupBy === g.value ? "default" : "outline"}
            className="h-8"
            onClick={() => setGroupBy(g.value)}
          >
            {g.label}
          </Button>
        ))}
        <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        {RANGES.map((r) => (
          <Button
            key={r.value}
            size="sm"
            variant={months === r.value ? "default" : "outline"}
            className="h-8"
            onClick={() => setMonths(r.value)}
          >
            {r.label}
          </Button>
        ))}
      </div>
      {agents.length === 0 ? (
        <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
          No agents registered yet.
        </div>
      ) : (
        <>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  {SERIES.map((s) => (
                    <linearGradient key={s.key} id={`exposure-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: CHART.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatUsdCompact(v)}
                  tick={{ fill: CHART.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                />
                <Tooltip
                  contentStyle={CHART.tooltip}
                  labelStyle={CHART.tooltipLabel}
                  formatter={(value, name) => [formatUsd(value), name]}
                />
                <Legend
                  verticalAlign="top"
                  height={28}
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => <span style={{ color: CHART.axis, fontSize: 12 }}>{value}</span>}
                />
                {SERIES.map((s) => (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    strokeWidth={2}
                    fill={`url(#exposure-${s.key})`}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="px-1 pt-3 text-xs text-muted-foreground">
            Authorized exposure {delta >= 0 ? "grew" : "fell"} by {formatUsd(Math.abs(delta))} over this period, ending at{" "}
            {last ? formatUsd(last.authorized) : "—"}.
          </p>
        </>
      )}
    </Panel>
  );
}