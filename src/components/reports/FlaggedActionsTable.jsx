import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Panel from "@/components/Panel";
import { StatusBadge, VerdictBadge } from "@/components/VerdictBadge";
import { displayUid, fmtDate } from "@/lib/metrics";
import { ScrollText } from "lucide-react";

const MAX_ROWS = 50;

/** The evidence behind the month's flagged count: what was stopped, and why. */
export default function FlaggedActionsTable({ actions = [], monthName }) {
  const shown = actions.slice(0, MAX_ROWS);

  return (
    <Panel
      title="Flagged Actions"
      description={`Actions held, blocked or denied in ${monthName}, with the policy that decided them.`}
      icon={ScrollText}
      contentClassName="p-0"
    >
      {shown.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-muted-foreground">
          No actions were flagged in {monthName}.
        </div>
      ) : (
        <>
          <div className="vs-scroll overflow-x-auto">
            <Table className="min-w-[900px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Request UID</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Decision</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Deciding Policy</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((r) => (
                  <TableRow key={r.id} className="transition-colors duration-200 hover:bg-surface/40">
                    <TableCell className="font-mono text-xs text-muted-foreground">{displayUid(r, "ACT")}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{fmtDate(r.created_date)}</TableCell>
                    <TableCell>
                      <div className="text-[13px] font-medium text-foreground">{r.agent_name || r.agent_id}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">{r.agent_id}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-foreground">{r.action_type}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.target_system}</TableCell>
                    <TableCell><VerdictBadge decision={r.decision} /></TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground" title={r.policy_matched_name || ""}>
                      {r.policy_matched_name || "No policy matched"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {actions.length > shown.length && (
            <div className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
              Showing the {MAX_ROWS} most recent of {actions.length} flagged actions. The Audit Trail has the full list.
            </div>
          )}
        </>
      )}
    </Panel>
  );
}