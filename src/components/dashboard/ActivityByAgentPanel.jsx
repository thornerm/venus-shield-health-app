import { useMemo } from "react";
import Panel from "@/components/Panel";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Bot } from "lucide-react";
import { fmtDate } from "@/lib/metrics";
import SkeletonRows from "@/components/SkeletonRows";

const MAX_ROWS = 10;

const TONE = {
  allow: "bg-allow",
  review: "bg-review",
  blocked: "bg-blocked",
};

/** Stacked verdict mix for one agent, so volume and disposition read at a glance. */
function MixBar({ allow, review, blocked, total }) {
  if (!total) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
      {[["allow", allow], ["review", review], ["blocked", blocked]].map(([key, value]) =>
        value ? (
          <span
            key={key}
            className={TONE[key]}
            style={{ width: `${(value / total) * 100}%` }}
            title={`${value} ${key}`}
          />
        ) : null
      )}
    </div>
  );
}

/** Per-agent breakdown of recorded governance activity on the dashboard. */
export default function ActivityByAgentPanel({ actions = [], loading }) {
  const rows = useMemo(() => {
    const map = new Map();
    for (const a of actions) {
      const id = a.agent_id || "unassigned";
      if (!map.has(id)) {
        map.set(id, {
          id,
          name: a.agent_name || a.agent_id || "Unassigned",
          total: 0,
          allow: 0,
          review: 0,
          blocked: 0,
          last: null,
        });
      }
      const row = map.get(id);
      row.total += 1;
      if (a.decision === "allow") row.allow += 1;
      else if (a.decision === "approval_required") row.review += 1;
      else if (a.decision === "blocked") row.blocked += 1;
      const t = new Date(a.created_date || 0).getTime();
      if (!Number.isNaN(t) && (!row.last || t > row.last)) row.last = t;
    }
    return [...map.values()].sort((x, y) => y.total - x.total);
  }, [actions]);

  const shown = rows.slice(0, MAX_ROWS);
  const blockedTotal = rows.reduce((n, r) => n + r.blocked, 0);
  const description = rows.length
    ? `${rows.length} agent${rows.length === 1 ? "" : "s"} recorded ${actions.length} action${actions.length === 1 ? "" : "s"} in this range, ${blockedTotal} blocked.`
    : "Which agents are acting, how much, and how governance disposed of their actions.";

  return (
    <Panel
      title="Activity by Agent"
      description={description}
      icon={Bot}
      contentClassName="p-0"
      action={
        <span className="vs-eyebrow">
          {rows.length} agent{rows.length === 1 ? "" : "s"}
        </span>
      }
    >
      {loading ? (
        <SkeletonRows rows={5} />
      ) : shown.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-muted-foreground">
          No agent activity recorded in this range yet.
        </div>
      ) : (
        <>
          <div className="vs-scroll overflow-x-auto">
            <Table className="min-w-[720px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead>Decision mix</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                  <TableHead className="text-right">Allowed</TableHead>
                  <TableHead className="text-right">Review</TableHead>
                  <TableHead className="text-right">Blocked</TableHead>
                  <TableHead>Last activity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="text-[13px] font-medium text-foreground">{row.name}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">{row.id}</div>
                    </TableCell>
                    <TableCell className="w-[160px]">
                      <MixBar allow={row.allow} review={row.review} blocked={row.blocked} total={row.total} />
                    </TableCell>
                    <TableCell className="text-right text-xs font-medium tabular-nums text-foreground">{row.total}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-allow">{row.allow}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-review">{row.review}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-blocked">{row.blocked}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {row.last ? fmtDate(new Date(row.last).toISOString()) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {rows.length > shown.length && (
            <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
              Showing the {shown.length} busiest of {rows.length} agents.
            </p>
          )}
        </>
      )}
    </Panel>
  );
}