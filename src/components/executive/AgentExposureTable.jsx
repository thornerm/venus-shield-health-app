import { Link } from "react-router-dom";
import Panel from "@/components/Panel";
import { RiskBadge } from "@/components/VerdictBadge";
import { formatUsd } from "@/lib/exposure";
import { FINANCIAL_LIMIT_MODES } from "@/lib/governance";
import { Bot } from "lucide-react";

/** Per-agent exposure detail, highest ceiling first. */
export default function AgentExposureTable({ rows }) {
  const sorted = [...rows].sort((a, b) => b.limit - a.limit);

  return (
    <Panel
      title="Exposure by Agent"
      description="Each agent's authorized ceiling, assessed risk, and how much of that ceiling has been executed."
      icon={Bot}
      contentClassName="p-0"
    >
      {sorted.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-muted-foreground">No agents registered yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left vs-eyebrow">
                <th className="px-5 py-2.5 font-semibold">Agent</th>
                <th className="px-3 py-2.5 font-semibold">Risk</th>
                <th className="px-3 py-2.5 text-right font-semibold">Ceiling</th>
                <th className="px-3 py-2.5 font-semibold">Mode</th>
                <th className="px-3 py-2.5 text-right font-semibold">Executed</th>
                <th className="px-3 py-2.5 text-right font-semibold">Pending</th>
                <th className="px-5 py-2.5 text-right font-semibold">Used</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const over = r.utilisation != null && r.utilisation > 100;
                return (
                  <tr key={r.id} className="border-b border-border/60 last:border-0">
                    <td className="px-5 py-3">
                      <Link to={`/passports/${encodeURIComponent(r.id)}`} className="font-medium text-foreground hover:text-primary">
                        {r.name}
                      </Link>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        {r.agent_id}
                        {!r.is_active && <span className="ml-2 rounded-full bg-muted px-1.5 py-0.5 font-body uppercase tracking-wider">Inactive</span>}
                      </div>
                    </td>
                    <td className="px-3 py-3"><RiskBadge level={r.risk} /></td>
                    <td className="px-3 py-3 text-right tabular-nums">{r.limit > 0 ? formatUsd(r.limit) : "—"}</td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">
                      {FINANCIAL_LIMIT_MODES[r.mode]?.label || r.mode}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">{formatUsd(r.executed)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">{formatUsd(r.pending)}</td>
                    <td className={`px-5 py-3 text-right tabular-nums ${over ? "text-blocked" : "text-foreground"}`}>
                      {r.utilisation == null ? "—" : `${r.utilisation}%`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}