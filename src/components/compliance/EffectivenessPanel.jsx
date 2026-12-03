const ROWS = [
  { key: "allow", label: "Allowed on first pass", tone: "bg-allow" },
  { key: "approval_required", label: "Held for human approval", tone: "bg-review" },
  { key: "blocked", label: "Blocked by policy or passport", tone: "bg-blocked" },
];

function Stat({ label, value, hint }) {
  return (
    <div>
      <div className="vs-eyebrow">{label}</div>
      <div className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">{value}</div>
      {hint && <div className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{hint}</div>}
    </div>
  );
}

/** Verdict distribution across evaluated actions, with effectiveness ratios. */
export default function EffectivenessPanel({ counts, firstPass, success }) {
  const total = counts.total || 0;
  return (
    <div>
      <div className="space-y-3.5">
        {ROWS.map((row) => {
          const value = counts[row.key] || 0;
          const pct = total ? Math.round((value / total) * 100) : 0;
          return (
            <div key={row.key}>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-foreground">{row.label}</span>
                <span className="tabular-nums text-muted-foreground">{value} · {pct}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                <div className={`h-full rounded-full ${row.tone}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4">
        <Stat label="First-pass allow rate" value={firstPass == null ? "—" : `${firstPass}%`} hint="Actions allowed with no human review." />
        <Stat
          label="Execution success"
          value={success.rate == null ? "Unknown" : `${success.rate}%`}
          hint={success.hasConfirmed ? `${success.succeeded} of ${success.total} confirmed runs.` : "No confirmed execution outcomes yet."}
        />
      </div>
    </div>
  );
}