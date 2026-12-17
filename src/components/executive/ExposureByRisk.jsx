import { Bar, BarChart, Cell, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Panel from "@/components/Panel";
import { CHART, RISK_COLORS } from "@/lib/chartTheme";
import { formatUsd, formatUsdCompact } from "@/lib/exposure";
import { ShieldAlert } from "lucide-react";

/** Authorized exposure split by each agent's assessed risk level. */
export default function ExposureByRisk({ data }) {
  const total = data.reduce((n, r) => n + r.exposure, 0);

  return (
    <Panel
      title="Exposure by Risk Score"
      description="Authorized financial ceiling of registered agents, grouped by each agent's assessed risk."
      icon={ShieldAlert}
      contentClassName="p-3 sm:p-4"
    >
      {total === 0 ? (
        <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
          No financial limits are set on any agent yet.
        </div>
      ) : (
        <>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="30%">
                <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: CHART.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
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
                  cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                  formatter={(value) => [formatUsd(value), "Exposure"]}
                />
                <Bar dataKey="exposure" name="Exposure" radius={[6, 6, 0, 0]} maxBarSize={88}>
                  {data.map((row) => (
                    <Cell key={row.key} fill={RISK_COLORS[row.key]} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 space-y-1.5">
            {data.map((row) => {
              const share = total > 0 ? Math.round((row.exposure / total) * 100) : 0;
              return (
                <li key={row.key} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: RISK_COLORS[row.key] }} />
                    <span className="font-medium text-foreground">{row.label}</span>
                    <span className="text-muted-foreground">
                      {row.agents} agent{row.agents === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    <span className="font-medium text-foreground">{formatUsd(row.exposure)}</span> · {share}%
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Panel>
  );
}