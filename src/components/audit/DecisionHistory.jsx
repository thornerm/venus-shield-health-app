import { fmtDate } from "@/lib/metrics";

export default function DecisionHistory({ entries }) {
  return (
    <div className="mt-4 border-t border-border pt-3.5">
      <div className="vs-eyebrow">Decision History</div>
      {entries.length === 0 ? <p className="mt-2 text-xs text-muted-foreground">No decision history recorded.</p> : (
        <ol className="mt-2 space-y-3">
          {entries.map((entry, i) => (
            <li key={i} className="rounded-md border border-border bg-card p-3 text-xs leading-relaxed">
              <div><span className="text-muted-foreground">Action:</span> {entry.action || "Not recorded"}</div>
              <div><span className="text-muted-foreground">Actor:</span> {entry.actor || "Not recorded"}</div>
              <div><span className="text-muted-foreground">Time:</span> {entry.timestamp ? fmtDate(entry.timestamp) : "Not recorded"}</div>
              <div className="break-words"><span className="text-muted-foreground">Reason:</span> {entry.reason || "Not recorded"}</div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}