import { cn } from "@/lib/utils";

const META = {
  succeeded: { label: "Succeeded", className: "border-allow/30 bg-allow/10 text-allow" },
  failed: { label: "Failed", className: "border-blocked/30 bg-blocked/10 text-blocked" },
  unknown: { label: "Awaiting report", className: "border-border bg-muted/40 text-muted-foreground" },
};

/** True only for an action that governance actually released for execution. */
export function wasReleased(record) {
  if (!record) return false;
  if (record.decision === "blocked" || record.status === "blocked") return false;
  if (record.status === "pending_approval" || record.status === "denied") return false;
  return true;
}

/** What the agent reported after it acted, on the record that authorised it. */
export default function OutcomeBadge({ record, className }) {
  if (!wasReleased(record)) return null;
  const meta = META[record.execution_outcome] || META.unknown;
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium", meta.className, className)}>
      {meta.label}
    </span>
  );
}