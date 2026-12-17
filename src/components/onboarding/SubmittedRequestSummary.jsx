import { FINANCIAL_LIMIT_MODES } from "@/lib/governance";

export default function SubmittedRequestSummary({ request }) {
  if (!request) return null;
  const evidence = request.linked_evidence || [];
  return (
    <div className="space-y-1 rounded-md border border-border bg-surface/40 p-3 text-sm" role="status">
      <p className="font-medium">Saved request details</p>
      <p>Request UID: {request.request_uid || "Not recorded"}</p>
      <p>Agent ID: {request.agent_id || "Not recorded"}</p>
      <p>Owner email: {request.owner_email || "Not recorded"}</p>
      <p>Environment: {request.environment || "Not recorded"}</p>
      <p>Financial limit: {request.financial_limit_usd == null ? "Not recorded" : `$${Number(request.financial_limit_usd).toLocaleString()}`} · {FINANCIAL_LIMIT_MODES[request.financial_limit_mode]?.label || "Not recorded"}</p>
      <p>Linked evidence: {evidence.length ? evidence.join(", ") : "None recorded"}</p>
    </div>
  );
}