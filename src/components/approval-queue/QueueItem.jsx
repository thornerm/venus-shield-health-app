import { Button } from "@/components/ui/button";
import { BlastRiskBadge } from "@/components/VerdictBadge";
import PolicyGapLine from "@/components/approval-queue/PolicyGapLine";
import { ageLabel, deadlineStatus, displayUid } from "@/lib/metrics";
import { ClipboardCheck, Eye, ShieldCheck } from "lucide-react";

function Pill({ tone, children }) {
  const cls =
    tone === "blocked"
      ? "bg-blocked/10 text-blocked"
      : tone === "review"
        ? "bg-review/10 text-review"
        : tone === "allow"
          ? "bg-allow/10 text-allow"
          : "bg-muted text-muted-foreground";
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${cls}`}>{children}</span>;
}

/** One pending item in the unified approval queue. */
export default function QueueItem({ kind, item, onReview, canApprove, blockedReason, missingPassport, identityCollision, policyConflicts }) {
  const isAgent = kind === "agent";
  const dl = deadlineStatus(item.deadline);
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4 last:border-0">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          {isAgent ? <ShieldCheck className="h-4 w-4" /> : <ClipboardCheck className="h-4 w-4" />}
        </span>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isAgent ? (item.request_type === "modified_passport" ? "Passport modification" : "New passport") : "Action"}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">{displayUid(item, isAgent ? "REQ" : "ACT")}</span>
            <span className="text-[14px] font-medium text-foreground">{isAgent ? item.name : item.action_type}</span>
            <Pill tone={dl.tone}>{dl.label}</Pill>
          </div>
          {missingPassport && <div className="text-xs text-review">Original passport not found. Review to deny or restore it before approval.</div>}
          {identityCollision && <div className="text-xs text-blocked">Agent ID collision. Review and resolve before approval.</div>}
          <PolicyGapLine conflicts={policyConflicts} />
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="font-mono">{item.agent_id}</span>
            <span>{ageLabel(item.created_date)}</span>
            <span className="font-mono">Record {item.id}</span>
            {!isAgent && <span>{item.target_system || "—"}</span>}
            {!isAgent && Number(item.amount_usd || 0) > 0 && <span>${Number(item.amount_usd).toLocaleString()}</span>}
            {!isAgent && <BlastRiskBadge score={item.blast_radius_score} />}
            <span>Requested by {item.requested_by || "—"}</span>
          </div>
        </div>
      </div>
      <Button size="sm" variant="outline" onClick={onReview} title={canApprove ? "" : blockedReason}>
        <Eye className="mr-1.5 h-3.5 w-3.5" /> Review
      </Button>
    </div>
  );
}