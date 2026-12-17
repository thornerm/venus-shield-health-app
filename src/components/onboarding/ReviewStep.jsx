import { ShieldCheck } from "lucide-react";
import { FINANCIAL_LIMIT_MODES } from "@/lib/governance";

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 py-2 last:border-0">
      <span className="vs-eyebrow pt-0.5">{label}</span>
      <span className="max-w-[62%] text-right text-sm text-foreground">{children}</span>
    </div>
  );
}

const list = (value) =>
  String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export default function ReviewStep({ form }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-surface/40 p-4">
        <Row label="Agent">{form.name} <span className="font-mono text-xs text-muted-foreground">{form.agent_id}</span></Row>
        <Row label="Owner">{form.owner_name} · {form.owner_email}</Row>
        <Row label="Request UID">{form.request_uid.trim() || "Generated on submission"}</Row>
        <Row label="Environment">{form.environment}</Row>
        <Row label="Purpose">{form.purpose}</Row>
        <Row label="Systems">{list(form.systems).join(", ") || "none"}</Row>
        <Row label="Data permissions">{list(form.data_permissions).join(", ") || "none"}</Row>
        <Row label="Linked evidence">{form.linked_evidence.split("\n").map((s) => s.trim()).filter(Boolean).join(", ") || "none"}</Row>
        <Row label="Autonomy"><span className="capitalize">{form.autonomy_level}</span></Row>
        <Row label="Financial limit">
          ${Number(form.financial_limit_usd || 0).toLocaleString()}
          <span className="text-muted-foreground"> · {FINANCIAL_LIMIT_MODES[form.financial_limit_mode].label}</span>
        </Row>
        <Row label="Prohibited">{list(form.prohibited_actions).join(", ") || "none"}</Row>
      </div>

      <div className="flex gap-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Submitting creates a <span className="font-medium text-foreground">pending approval request</span>, not a
          live passport. A governance approver must review and approve this boundary before the agent can act.
        </p>
      </div>
    </div>
  );
}