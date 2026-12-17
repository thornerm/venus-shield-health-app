import { AlertTriangle } from "lucide-react";

/** Compact policy-gap summary shown on a pending queue card. */
export default function PolicyGapLine({ conflicts }) {
  if (!conflicts?.length) return null;

  const top = conflicts[0];
  const extra = conflicts.length - 1;

  return (
    <div className={`flex items-start gap-1.5 text-xs ${top.severity === "high" ? "text-blocked" : "text-review"}`}>
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span>
        <span className="font-medium">
          {conflicts.length} policy gap{conflicts.length === 1 ? "" : "s"}
        </span>
        {" — "}
        {top.title}: {top.message}
        {extra > 0 && <span className="text-muted-foreground"> · +{extra} more</span>}
      </span>
    </div>
  );
}