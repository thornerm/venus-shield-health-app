import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Panel from "@/components/Panel";
import { CHART } from "@/lib/chartTheme";
import { agentRiskTrend, HIGH_BAND, MEDIUM_BAND, SERIES_COLORS, riskBand } from "@/lib/riskTrend";
import { Activity } from "lucide-react";

const BAND_LABEL = { high: "High risk", medium: "Medium risk", low: "Low risk" };

/**
 * Daily 0–100 risk score for every active agent across the last 30 days.
 * The score blends what each passport permits with what the agent actually
 * attempted in the trailing week.
 */
export default function AgentRiskTrendChart({ agents, actions }) {
  const { active, points } = useMemo(() => agentRiskTrend(agents, actions, { days: 30 }), [agents, actions]);

  const series = active.map((ag, i) => ({
    key: ag.agent_id,
    name: ag.name || ag.agent_id,
    color: SERIES_COLORS[i % SERIES_COLORS.length],
  }));

  const latest = points[points.length - 1] || {};
  const ranked = series
    .map((s) => ({ ...s, score: Number(latest[s.key]) || 0 }))
    .sort((a, b) => b.score - a.score);
  const worst = ranked[0];

  return (
    <Panel
      title="Agent Risk Scores — Last 30 Days"
      description="A daily 0–100 assessment for every active agent, combining each passport's permissions with the actions it attempted. Dashed lines mark the medium and high risk bands."
      icon={Activity}
      contentClassName="p-3 sm:p-4"
    >
      {active.length === 0 ? (
        <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
          No active agents to assess yet.
        </div>
      ) : (
        <>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CHART.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  tick={{ fill: CHART.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                />
                <ReferenceLine y={MEDIUM_BAND} stroke="#F59E0B" strokeDasharray="4 4" strokeOpacity={0.5} />
                <ReferenceLine y={HIGH_BAND} stroke="#EF4444" strokeDasharray="4 4" strokeOpacity={0.5} />
                <Tooltip
                  contentStyle={CHART.tooltip}
                  labelStyle={CHART.tooltipLabel}
                  formatter={(value, name) => [`${value} / 100 · ${BAND_LABEL[riskBand(value)]}`, name]}
                />
                <Legend
                  verticalAlign="top"
                  height={30}
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => <span style={{ color: CHART.axis, fontSize: 12 }}>{value}</span>}
                />
                {series.map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.name}
                    stroke={s.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {worst && (
            <p className="px-1 pt-3 text-xs text-muted-foreground">
              Highest current score: <span className="font-medium text-foreground">{worst.name}</span> at {worst.score} / 100
              ({BAND_LABEL[riskBand(worst.score)].toLowerCase()}). {active.length} active agent
              {active.length === 1 ? "" : "s"} assessed.
            </p>
          )}
        </>
      )}
    </Panel>
  );
}