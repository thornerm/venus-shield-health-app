import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import Panel from "@/components/Panel";
import StatTile from "@/components/StatTile";
import { CHART, VERDICT_COLORS } from "@/lib/chartTheme";
import { ShieldCheck, CheckCircle2, Flag, Ban, Clock } from "lucide-react";

const SERIES = [
  { key: "successful", label: "Successful", color: VERDICT_COLORS.allow },
  { key: "flagged", label: "Flagged", color: VERDICT_COLORS.approval_required },
  { key: "failed", label: "Failed after allow", color: VERDICT_COLORS.blocked },
];

/** The review view: successful versus flagged, in one screen, no drill-down needed. */
export default function CisoSummary({ report, monthName }) {
  if (!report) return null;

  const slices = SERIES.filter((s) => report[s.key] > 0).map((s) => ({ name: s.label, value: report[s.key], color: s.color }));
  const pct = (value) => (report.total ? Math.round((value / report.total) * 100) : 0);

  return (
    <Panel
      title="CISO Summary"
      description={`Governance outcomes for ${monthName}, stated in the terms a security review needs.`}
      icon={ShieldCheck}
    >
      {report.total === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No agent actions were governed in {monthName}.</p>
      ) : (
        <div className="space-y-6">
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Venus Shield governed <strong className="font-semibold text-foreground">{report.total}</strong> agent
            action{report.total === 1 ? "" : "s"} across <strong className="font-semibold text-foreground">{report.agents}</strong> agent
            {report.agents === 1 ? "" : "s"} and {report.systems} connected system{report.systems === 1 ? "" : "s"} in {monthName}.{" "}
            <strong className="font-semibold text-allow">{report.successful}</strong> ran without intervention, and{" "}
            <strong className="font-semibold text-review">{report.flagged}</strong> were flagged for human review or stopped
            {report.failed > 0 ? `, with ${report.failed} allowed action${report.failed === 1 ? "" : "s"} reporting a failure afterwards` : ""}.
          </p>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                {SERIES.map((s) => (
                  report[s.key] > 0 ? (
                    <div key={s.key} style={{ width: `${pct(report[s.key])}%`, backgroundColor: s.color }} title={`${s.label}: ${report[s.key]}`} />
                  ) : null
                ))}
              </div>

              <ul className="space-y-2.5">
                {SERIES.map((s) => (
                  <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="truncate text-foreground">{s.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      <span className="font-semibold text-foreground">{report[s.key]}</span> · {pct(report[s.key])}%
                    </span>
                  </li>
                ))}
              </ul>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Flagged actions break down as {report.held} awaiting a decision, {report.blocked} blocked by policy
                or passport, and {report.denied} denied by a reviewer.
              </p>
            </div>

            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={slices} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} stroke="none">
                    {slices.map((s) => <Cell key={s.name} fill={s.color} />)}
                  </Pie>
                  <Tooltip contentStyle={CHART.tooltip} labelStyle={CHART.tooltipLabel} itemStyle={{ color: CHART.axis }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile label="Successful" value={report.successful} icon={CheckCircle2} tone="green" hint={`${report.successRate}% of all actions`} />
            <StatTile label="Flagged" value={report.flagged} icon={Flag} tone="amber" hint={`${report.held} awaiting decision`} />
            <StatTile label="Blocked" value={report.blocked} icon={Ban} tone="red" hint={`${report.denied} denied by a reviewer`} />
            <StatTile label="Awaiting Confirmation" value={report.awaitingReport} icon={Clock} tone="blue" hint={`${report.confirmed} executions confirmed`} />
          </div>
        </div>
      )}
    </Panel>
  );
}