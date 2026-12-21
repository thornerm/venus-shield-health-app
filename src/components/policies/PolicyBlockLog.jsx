import Panel from "@/components/Panel";
import { VerdictBadge } from "@/components/VerdictBadge";
import { fmtDate } from "@/lib/metrics";
import { Ban } from "lucide-react";

/** The engine writes "1. [timestamp] POLICY BLOCK: …" — keep only the sentence. */
const strip = (line) => String(line).replace(/^\d+\.\s*\[[^\]]*\]\s*[A-Z ]+:\s*/, "");

const reasonOf = (record) => {
  const reasons = (record.reasons || []).map(strip);
  const hit =
    reasons.find((r) => /requires BLOCKED/i.test(r)) ||
    reasons.find((r) => /prohibited list|authorized systems|exfiltration|hard cap/i.test(r));
  if (hit) return hit;
  return reasons[reasons.length - 1] || "—";
};

/** Every action this policy stopped, with the rule that produced the block. */
export default function PolicyBlockLog({ records = [], loading, count }) {
  return (
    <Panel
      title="Blocked Actions"
      description="Every agent action this policy stopped, with the rule that produced the block and the engine's stated reason."
      icon={Ban}
      contentClassName="p-0"
    >
      {loading ? (
        <div className="px-5 py-12 text-center text-sm text-muted-foreground">Loading blocked actions…</div>
      ) : records.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-muted-foreground">
          No action has been blocked by this policy yet.
        </div>
      ) : (
        <>
          <div className="vs-scroll overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left vs-eyebrow">
                  <th className="px-5 py-2.5 font-semibold">When</th>
                  <th className="px-3 py-2.5 font-semibold">Agent</th>
                  <th className="px-3 py-2.5 font-semibold">Action</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
                  <th className="px-3 py-2.5 font-semibold">Triggering Rule</th>
                  <th className="px-5 py-2.5 font-semibold">Reason</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => {
                  const rule = (r.policy_matches || []).find((m) => m.name === r.policy_matched_name);
                  return (
                    <tr key={r.id} className="border-b border-border/60 align-top last:border-0">
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-muted-foreground">
                        {fmtDate(r.created_date)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-foreground">{r.agent_name || r.agent_id}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">{r.agent_id}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-foreground">{r.action_type}</div>
                        <div className="text-xs text-muted-foreground">{r.target_system}</div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">
                        {Number(r.amount_usd) > 0 ? `$${Number(r.amount_usd).toLocaleString()}` : "—"}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-foreground">{r.policy_matched_name || "—"}</span>
                          {rule?.priority != null && (
                            <span className="rounded-full border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                              priority {rule.priority}
                            </span>
                          )}
                          <VerdictBadge decision={rule?.required_decision || "blocked"} />
                        </div>
                      </td>
                      <td className="max-w-md px-5 py-3 text-xs leading-relaxed text-muted-foreground">
                        {reasonOf(r)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {count != null && count > records.length && (
            <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
              Showing the {records.length} most recent of {count} blocked actions.
            </p>
          )}
        </>
      )}
    </Panel>
  );
}