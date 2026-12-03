import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge, VerdictBadge } from "@/components/VerdictBadge";
import { fmtDate } from "@/lib/metrics";

/** Most recent blocked / denied actions — the breaches a compliance owner cares about. */
export default function BreachTable({ breaches }) {
  if (!breaches.length) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        No policy breaches recorded. Every evaluated action stayed within its passport.
      </div>
    );
  }

  return (
    <div className="vs-scroll overflow-x-auto">
      <Table className="min-w-[720px]">
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>Agent</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Target</TableHead>
            <TableHead>Policy</TableHead>
            <TableHead>Outcome</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {breaches.map((b) => (
            <TableRow key={b.id} className="transition-colors duration-200 hover:bg-surface/40">
              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{fmtDate(b.created_date)}</TableCell>
              <TableCell>
                <div className="text-[13px] font-medium text-foreground">{b.agent_name || b.agent_id}</div>
                <div className="font-mono text-[10px] text-muted-foreground">{b.agent_id}</div>
              </TableCell>
              <TableCell className="font-mono text-xs text-foreground">{b.action_type}</TableCell>
              <TableCell className="text-xs text-muted-foreground">{b.target_system || "—"}</TableCell>
              <TableCell className="max-w-[190px] truncate text-xs text-muted-foreground" title={b.policy_matched_name || ""}>
                {b.policy_matched_name || "Passport rule"}
              </TableCell>
              <TableCell>
                <div className="flex flex-col items-start gap-1.5">
                  <VerdictBadge decision={b.decision} />
                  <StatusBadge status={b.status} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}