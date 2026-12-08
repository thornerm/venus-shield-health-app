import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Panel from "@/components/Panel";
import { CHART, RISK_COLORS } from "@/lib/chartTheme";
import { riskForAgent } from "@/lib/governance";

const LEVELS = [
  { key: "high", label: "High" },
  { key: "medium", label: "Medium" },
  { key: "low", label: "Low" },
];

const STATUS = [
  { key: "active", label: "Active", color: "#D4AF37" },
  { key: "inactive", label: "Inactive", color: "#94A3B8" },
];

/** Agents per assessed risk level, split by whether the agent is currently active. */
export default function RiskStatusChart({ agents, actions }) {
  const data = useMemo(() => {
    const rows = LEVELS.map((l) => ({ key: l.key, label: l.label, active: 0, inactive: 0, color: RISK_COLORS[l.key] }));
    const byKey = new Map(rows.map((r) => [r.key, r]));
    for (const ag of agents) {
      const row = byKey.get(riskForAgent(ag, actions).level);
      if (!row) continue;
      if (ag.is_active === false) row.inactive++;
      else row.active++;
    }
    return rows;
  }, [agents, actions]);

  const activeTotal = data.reduce((n, r) => n + r.active, 0);
  const inactiveTotal = data.reduce((n, r) => n + r.inactive, 0);
  const highActive = data.find((r) => r.key === "high")?.active || 0;
  const highInactive = data.find((r) => r.key === "high")?.inactive || 0;

  return (
    <Panel
      title="Risk by Active Status"
      description="Registered agents grouped by assessed risk, split by whether each agent is currently active."
      action={
        <div className="flex items-center gap-3">
          {STATUS.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      }
      contentClassName="p-3 sm:p-4"
    >
      {agents.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
          No agents registered yet.
        </div>
      ) : (
        <>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="28%">
                <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART.axis, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: CHART.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  contentStyle={CHART.tooltip}
                  labelStyle={CHART.tooltipLabel}
                  cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                  labelFormatter={(label) => `${label} risk`}
                />
                {STATUS.map((s, i) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    stackId="status"
                    fill={s.color}
                    fillOpacity={0.85}
                    radius={i === STATUS.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    maxBarSize={72}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="px-1 pt-3 text-xs text-muted-foreground">
            {activeTotal} of {agents.length} agents active
            {inactiveTotal > 0 ? ` · ${inactiveTotal} inactive` : ""}
            {highActive + highInactive > 0
              ? ` · high risk: ${highActive} active, ${highInactive} inactive`
              : ""}
            .
          </p>
        </>
      )}
    </Panel>
  );
}