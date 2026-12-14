import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Panel from "@/components/Panel";
import { cn } from "@/lib/utils";
import { CalendarRange } from "lucide-react";

/** One row per calendar month, so a reviewer can see the trend at a glance. */
export default function MonthlyBreakdownTable({ reports, activeKey }) {
  return (
    <Panel
      title="Month by Month"
      description="Every month with governed activity. Successful and flagged always sum to the month's total."
      icon={CalendarRange}
      contentClassName="p-0"
    >
      <div className="vs-scroll overflow-x-auto">
        <Table className="min-w-[820px]">
          <TableHeader>
            <TableRow>
              <TableHead>Month</TableHead>
              <TableHead className="text-right">Actions</TableHead>
              <TableHead className="text-right">Successful</TableHead>
              <TableHead className="text-right">Flagged</TableHead>
              <TableHead className="text-right">Blocked</TableHead>
              <TableHead className="text-right">Denied</TableHead>
              <TableHead className="text-right">Success Rate</TableHead>
              <TableHead className="text-right">Agents</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((r) => (
              <TableRow key={r.key} className={cn("transition-colors duration-200 hover:bg-surface/40", r.key === activeKey && "bg-surface/40")}>
                <TableCell className={cn("text-[13px] font-medium", r.key === activeKey ? "text-primary" : "text-foreground")}>{r.label}</TableCell>
                <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{r.total}</TableCell>
                <TableCell className="text-right text-xs tabular-nums text-allow">{r.successful}</TableCell>
                <TableCell className="text-right text-xs tabular-nums text-review">{r.flagged}</TableCell>
                <TableCell className="text-right text-xs tabular-nums text-blocked">{r.blocked}</TableCell>
                <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{r.denied}</TableCell>
                <TableCell className="text-right text-xs tabular-nums text-foreground">{r.successRate == null ? "—" : `${r.successRate}%`}</TableCell>
                <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{r.agents}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Panel>
  );
}