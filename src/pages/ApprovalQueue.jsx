import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import QueueItem from "@/components/approval-queue/QueueItem";
import ReviewPanel from "@/components/ReviewPanel";
import SkeletonRows from "@/components/SkeletonRows";
import { approveAgentRequest, approveAction, denyAgentRequest, denyAction } from "@/lib/governance";
import { fetchAll } from "@/lib/fetchAll";
import { detectPolicyConflicts } from "@/lib/policyGaps";
import { useAuth } from "@/lib/AuthContext";
import { AlertTriangle, CheckCircle2, ClipboardList, RefreshCw, ShieldAlert } from "lucide-react";

const FILTERS = [
  { value: "all", label: "All pending" },
  { value: "agent", label: "Passport requests" },
  { value: "action", label: "Actions" },
];

const isOverdue = (item) => !!item.deadline && new Date(item.deadline).getTime() < Date.now();

function Counter({ label, value, tone }) {
  const color = tone === "blocked" ? "text-blocked" : tone === "review" ? "text-review" : "text-foreground";
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-soft">
      <div className="vs-eyebrow">{label}</div>
      <div className={`mt-2 font-heading text-[26px] font-bold leading-none tabular-nums ${color}`}>{value}</div>
    </div>
  );
}

export default function ApprovalQueue() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [actions, setActions] = useState([]);
  const [agents, setAgents] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [review, setReview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  const load = async () => {
    setLoading(true);
    const [requestPage, actionPage, agentList, policyList] = await Promise.all([
      base44.entities.AgentApprovalRequest.filter({ status: "pending" }, { sort: "-created_date", limit: 100 }),
      base44.entities.ActionRecord.filter({ status: "pending_approval" }, { sort: "-created_date", limit: 100 }),
      fetchAll(base44.entities.ShieldAgent),
      fetchAll(base44.entities.ShieldPolicy, { is_active: true }).catch(() => []),
    ]);
    setRequests(requestPage?.items || []);
    setActions(actionPage?.items || []);
    setAgents(agentList || []);
    setPolicies(policyList || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const actor = user
    ? { id: user.id, name: user.full_name, email: user.email, display: `${user.full_name || ""} <${user.email || ""}>`.trim(), role: user.role }
    : null;
  const canDecide = actor?.role === "admin";
  const canApproveAgent = (r) => {
    const agent = r.request_type === "modified_passport" ? agents.find((a) => a.agent_id === r.agent_id) : null;
    return canDecide && r.created_by_id !== actor?.id && (!agent?.owner_email || !actor?.email || agent.owner_email.toLowerCase() !== actor.email.toLowerCase());
  };
  const canApproveAction = (a) => canDecide && a.requested_by !== actor?.display;
  const missingPassport = (r) => canDecide && !loading && r.request_type === "modified_passport" && !agents.some((agent) => agent.agent_id === r.agent_id);
  const identityCollision = (r) => {
    if (!canDecide || loading) return false;
    const matches = agents.filter((agent) => agent.agent_id === r.agent_id).length;
    return r.request_type === "modified_passport" ? matches > 1 : matches > 0;
  };
  // Only modification requests with detected conflicts are flagged.
  const conflictsFor = (r) => detectPolicyConflicts(r, policies);

  const queue = useMemo(() => {
    const all = [
      ...requests.map((item) => ({ kind: "agent", item })),
      ...actions.map((item) => ({ kind: "action", item })),
    ];
    const filtered = filter === "all" ? all : all.filter((e) => e.kind === filter);
    // Overdue first, then oldest — the backlog that has waited longest leads.
    return filtered.sort((x, y) => {
      const ox = isOverdue(x.item) ? 0 : 1;
      const oy = isOverdue(y.item) ? 0 : 1;
      if (ox !== oy) return ox - oy;
      return new Date(x.item.created_date || 0) - new Date(y.item.created_date || 0);
    });
  }, [requests, actions, filter]);

  const overdueCount = [...requests, ...actions].filter(isOverdue).length;

  const removeEntry = (entry) => {
    if (entry.kind === "agent") setRequests((prev) => prev.filter((r) => r.id !== entry.item.id));
    else setActions((prev) => prev.filter((a) => a.id !== entry.item.id));
  };

  const run = async (fn, entry, outcome) => {
    setBusy(outcome);
    setError("");
    setSuccess(null);
    try {
      const res = await fn();
      if (res?.ok !== true) setError(res?.error || "The decision could not be confirmed. Please refresh and try again.");
      else {
        removeEntry(entry);
        setReview(null);
        setSuccess({ text: `${entry.item.request_uid || entry.item.name || entry.item.action_type || "Request"} was ${outcome}.`, agentId: outcome === "approved" && entry.kind === "agent" ? res.agent?.id : null });
      }
    } catch (e) {
      setError(e?.message || "Decision failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = (reason) => {
    if (!review) return;
    const { kind, item } = review;
    if (kind === "agent") run(() => approveAgentRequest(item.id, actor, reason), review, "approved");
    else run(() => approveAction(item.id, actor, reason), review, "approved");
  };

  const handleDeny = (reason) => {
    if (!review) return;
    const { kind, item } = review;
    if (kind === "agent") run(() => denyAgentRequest(item.id, actor, reason), review, "denied");
    else run(() => denyAction(item.id, actor, reason), review, "denied");
  };

  const reviewItem = review?.item;
  const reviewCanApprove = review ? (review.kind === "agent" ? canApproveAgent(reviewItem) : canApproveAction(reviewItem)) : false;
  const reviewBlockedReason = !canDecide
    ? "Only a governance admin can approve or deny."
    : "You cannot approve your own request — another admin must review it.";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approval Queue"
        subtitle="Every pending passport request and escalated action in one place, oldest first, for rapid administrator review."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button size="sm" asChild><Link to="/agent-onboarding">New request</Link></Button>
          </>
        }
      />

      {!canDecide && !loading && (
        <div className="flex items-start gap-2 rounded-xl border border-review/30 bg-review/10 px-4 py-2.5 text-sm text-review">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          You can review every item, but only a governance admin can record a decision.
        </div>
      )}

      {success && <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-allow/30 bg-allow/10 px-4 py-2.5 text-sm text-allow"><CheckCircle2 className="h-4 w-4 shrink-0" />{success.text}{success.agentId && <Link className="font-semibold underline" to={`/passports/${encodeURIComponent(success.agentId)}`}>View passport and version history</Link>}</div>}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-blocked/30 bg-blocked/10 px-4 py-2.5 text-sm text-blocked">
          <AlertTriangle className="h-4 w-4 shrink-0" />{error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Counter label="Awaiting decision" value={requests.length + actions.length} />
        <Counter label="Overdue" value={overdueCount} tone={overdueCount > 0 ? "blocked" : undefined} />
        <Counter label="Passport requests" value={requests.length} tone="review" />
        <Counter label="Escalated actions" value={actions.length} tone="review" />
      </div>

      <Panel
        title="Unified Queue"
        description="Approve or deny with a required reason. Every decision is preserved in the audit trail."
        icon={ClipboardList}
        contentClassName="p-0"
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((f) => (
              <Button
                key={f.value}
                size="sm"
                variant={filter === f.value ? "default" : "outline"}
                className="h-8"
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </Button>
            ))}
          </div>
        }
      >
        {loading ? (
          <SkeletonRows rows={6} />
        ) : queue.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center text-sm text-muted-foreground">
            <CheckCircle2 className="mb-2 h-8 w-8 text-allow/70" />
            {filter === "all" ? "The queue is clear. Nothing is waiting on a human decision." : "No items in this view."}
          </div>
        ) : (
          queue.map((entry) => (
            <QueueItem
              key={`${entry.kind}-${entry.item.id}`}
              kind={entry.kind}
              item={entry.item}
              onReview={() => { setError(""); setSuccess(null); setReview(entry); }}
              canApprove={entry.kind === "agent" ? canApproveAgent(entry.item) : canApproveAction(entry.item)}
              blockedReason={reviewBlockedReason}
              missingPassport={entry.kind === "agent" && missingPassport(entry.item)}
              identityCollision={entry.kind === "agent" && identityCollision(entry.item)}
              policyConflicts={entry.kind === "agent" ? conflictsFor(entry.item) : []}
            />
          ))
        )}
      </Panel>

      <ReviewPanel
        open={!!review}
        onOpenChange={(open) => !open && !busy && setReview(null)}
        item={reviewItem}
        kind={review?.kind}
        passport={review?.kind === "action" ? agents.find((a) => a.agent_id === reviewItem?.agent_id) : null}
        onApprove={handleApprove}
        onDeny={handleDeny}
        canApprove={reviewCanApprove}
        cannotApproveReason={reviewBlockedReason}
        decisionError={error}
        approvalWarning={review?.kind === "agent" && identityCollision(reviewItem) ? "This agent ID conflicts with an existing passport. Resolve the collision before approving, or deny this request." : review?.kind === "agent" && missingPassport(reviewItem) ? "The original passport was not found. Restore it before approving, or deny this request." : null}
        policyConflicts={review?.kind === "agent" ? conflictsFor(reviewItem) : []}
        onRefresh={() => { setReview(null); setError(""); load(); }}
        busy={busy}
      />
    </div>
  );
}