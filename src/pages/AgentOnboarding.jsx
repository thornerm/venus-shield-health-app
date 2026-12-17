import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import StepIndicator from "@/components/onboarding/StepIndicator";
import IdentityStep from "@/components/onboarding/IdentityStep";
import AccessStep from "@/components/onboarding/AccessStep";
import GuardrailsStep from "@/components/onboarding/GuardrailsStep";
import ReviewStep from "@/components/onboarding/ReviewStep";
import SubmittedRequestSummary from "@/components/onboarding/SubmittedRequestSummary";
import { useAuth } from "@/lib/AuthContext";
import { generateRequestUid } from "@/lib/metrics";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Rocket } from "lucide-react";

const STEPS = ["Identity", "Access", "Guardrails", "Review"];

const EMPTY_FORM = {
  agent_id: "",
  request_uid: "",
  environment: "prod",
  name: "",
  owner_name: "",
  owner_email: "",
  purpose: "",
  systems: "",
  data_permissions: "",
  autonomy_level: "standard",
  financial_limit_usd: "",
  financial_limit_mode: "approval_threshold",
  linked_evidence: "",
  prohibited_actions: "export_database",
};

const splitList = (value) =>
  String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export default function AgentOnboarding() {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  // The agent owner defaults to the signed-in requester but stays editable.
  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        owner_name: f.owner_name || user.full_name || "",
        owner_email: f.owner_email || user.email || "",
      }));
    }
  }, [user?.id, user?.full_name, user?.email]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    if (step === 0) {
      if (!form.agent_id.trim() || !form.name.trim() || !form.owner_name.trim() || !form.owner_email.trim() || !form.purpose.trim()) {
        return "Agent ID, name, owner name, owner email and purpose are required.";
      }
    }
    if (step === 1 && splitList(form.systems).length === 0) {
      return "List at least one authorized system — otherwise every action is blocked.";
    }
    if (step === 2 && (String(form.financial_limit_usd).trim() === "" || !Number.isFinite(Number(form.financial_limit_usd)) || Number(form.financial_limit_usd) < 0)) {
      return "Enter a valid financial limit of zero or more.";
    }
    return "";
  };

  const next = () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const back = () => {
    setError("");
    setStep((s) => Math.max(s - 1, 0));
  };

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const requesterDisplay = user ? `${user.full_name || ""} <${user.email || ""}>`.trim() : "";
      const requestUid = form.request_uid.trim() || generateRequestUid("REQ");
      const saved = await base44.entities.AgentApprovalRequest.create({
        request_type: "new_agent",
        request_uid: requestUid,
        agent_id: form.agent_id.trim(),
        environment: form.environment,
        name: form.name.trim(),
        owner_name: form.owner_name.trim(),
        owner_email: form.owner_email.trim(),
        purpose: form.purpose.trim(),
        systems: splitList(form.systems),
        financial_limit_usd: Number(form.financial_limit_usd),
        financial_limit_mode: form.financial_limit_mode,
        linked_evidence: form.linked_evidence.split("\n").map((s) => s.trim()).filter(Boolean),
        autonomy_level: form.autonomy_level,
        prohibited_actions: splitList(form.prohibited_actions),
        data_permissions: splitList(form.data_permissions),
        requested_by: requesterDisplay,
        status: "pending",
        approval_token: "tok_" + Math.random().toString(36).slice(2, 12),
      });
      setSubmitted({ name: saved.name, requestUid: saved.request_uid, request: saved });
    } catch (err) {
      setError(err?.message || "Submission failed.");
    }
    setSubmitting(false);
  };

  const restart = () => {
    setSubmitted(null);
    setStep(0);
    setError("");
    setForm({ ...EMPTY_FORM, owner_name: user?.full_name || "", owner_email: user?.email || "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agent Onboarding"
        subtitle="Create a passport approval request in four steps: identity and environment, access and evidence, guardrails, then review."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/approval-queue">Open Approval Queue</Link>
          </Button>
        }
      />

      {submitted ? (
        <Panel title="Request submitted" icon={CheckCircle2} className="max-w-2xl">
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-allow/10 px-4 py-3 text-sm text-allow">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <span className="font-medium">{submitted.name}</span> is now pending human approval
                <span className="font-mono"> ({submitted.requestUid})</span>. No agent acts until its passport is approved.
              </span>
            </div>
            <SubmittedRequestSummary request={submitted.request} />
            <p className="text-sm leading-relaxed text-muted-foreground">
              A governance approver reviews the requested autonomy, systems, financial limit and prohibited actions. Approval
              provisions the passport into the registry and the agent can then be evaluated.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/approval-queue">Go to Approval Queue</Link>
              </Button>
              <Button variant="outline" onClick={restart}>
                <Rocket className="mr-2 h-4 w-4" /> Onboard another agent
              </Button>
            </div>
          </div>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel
            title={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`}
            description="Every step is recorded on the approval request for the reviewer."
            icon={Rocket}
            className="lg:col-span-2"
          >
            <div className="space-y-6">
              <StepIndicator steps={STEPS} current={step} />

              {step === 0 && <IdentityStep form={form} set={set} />}
              {step === 1 && <AccessStep form={form} set={set} />}
              {step === 2 && <GuardrailsStep form={form} set={set} />}
              {step === 3 && <ReviewStep form={form} />}

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-blocked/30 bg-blocked/10 px-3.5 py-2.5 text-sm text-blocked">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
                <Button variant="outline" onClick={back} disabled={step === 0 || submitting}>
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                {step < STEPS.length - 1 ? (
                  <Button onClick={next}>
                    Continue <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={submit} disabled={submitting}>
                    {submitting ? "Submitting…" : "Submit for approval"}
                  </Button>
                )}
              </div>
            </div>
          </Panel>

          <Panel title="What approval changes" className="h-fit">
            <ol className="space-y-3 text-sm text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">1. Request recorded.</span> Your answers become a pending approval
                request, attributed to you.
              </li>
              <li>
                <span className="font-medium text-foreground">2. Human review.</span> An admin checks the boundary against what
                the agent is meant to do.
              </li>
              <li>
                <span className="font-medium text-foreground">3. Passport provisioned.</span> On approval the agent enters the
                registry with this exact boundary.
              </li>
              <li>
                <span className="font-medium text-foreground">4. Enforced at runtime.</span> Every action is evaluated against
                the passport and active policies.
              </li>
            </ol>
            <div className="mt-4 rounded-xl border border-border bg-surface/40 p-3 text-xs leading-relaxed text-muted-foreground">
              "No agent acts in the business until its passport is human-approved."
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}