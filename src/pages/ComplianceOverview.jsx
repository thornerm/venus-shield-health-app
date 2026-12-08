import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import MetricCard from "@/components/dashboard/MetricCard";
import EffectivenessPanel from "@/components/compliance/EffectivenessPanel";
import BreachTable from "@/components/compliance/BreachTable";
import HealthChecks from "@/components/compliance/HealthChecks";
import SkeletonCards from "@/components/SkeletonCards";
import { executionSuccessRate, firstPassAllowRate, verdictCounts } from "@/lib/metrics";
import { fetchAll } from "@/lib/fetchAll";
import { Activity, Ban, Gauge, RefreshCw, ScrollText, ShieldCheck } from "lucide-react";

const WEEK = 7 * 86400000;

export default function ComplianceOverview() {
  const [actions, setActions] = useState([]);
  const [agents, setAgents] = useState([]);
  const [requests, setRequests] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [actionPage, agentList, requestPage, policyList] = await Promise.all([
      base44.entities.ActionRecord.filter({}, { sort: "-created_date", limit: 500 }),
      fetchAll(base44.entities.ShieldAgent),
      base44.entities.AgentApprovalRequest.filter({}, { sort: "-created_date", limit: 200 }),
      fetchAll(base44.entities.ShieldPolicy),
    ]);
    setActions(actionPage?.items || []);
    setAgents(agentList || []);
    setRequests(requestPage?.items || []);
    setPolicies(policyList || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const counts = verdictCounts(actions);
  const firstPass = firstPassAllowRate(actions);
  const success = executionSuccessRate(actions);
  const breaches = actions.filter((a) => a.decision === "blocked" || a.status === "denied").slice(0, 12);

  const recentBreaches = actions.filter(
    (a) => (a.decision === "blocked" || a.status === "denied") && new Date(a.created_date || 0).getTime() >= Date.now() - WEEK
  ).length;

  const activeAgents = agents.filter((a) => a.is_active !== false);
  const fullAutonomy = activeAgents.filter((a) => a.autonomy_level === "full").length;
  const needsAttention = agents.filter((a) => a.review_status === "needs_attention").length;
  const expired = agents.filter((a) => a.passport_expires_at && new Date(a.passport_expires_at).getTime() < Date.now()).length;
  const pending = requests.filter((r) => r.status === "pending").length;
  const activePolicies = policies.filter((p) => p.is_active !== false).length;

  const checks = [
    { label: "Policy coverage", status: activePolicies > 0 ? "pass" : "fail", detail: `${activePolicies} active polic${activePolicies === 1 ? "y" : "ies"} enforcing verdicts.` },
    { label: "Recent policy breaches", status: recentBreaches === 0 ? "pass" : recentBreaches <= 3 ? "warn" : "fail", detail: `${recentBreaches} blocked or denied action${recentBreaches === 1 ? "" : "s"} in the last 7 days.` },
    { label: "Passport review state", status: needsAttention === 0 ? "pass" : "warn", detail: `${needsAttention} passport${needsAttention === 1 ? "" : "s"} flagged for attention.` },
    { label: "Full autonomy exposure", status: fullAutonomy === 0 ? "pass" : "warn", detail: `${fullAutonomy} active agent${fullAutonomy === 1 ? "" : "s"} running without human review.` },
    { label: "Passport expiry", status: expired === 0 ? "pass" : "fail", detail: `${expired} passport${expired === 1 ? "" : "s"} past their expiration date.` },
    { label: "Approval backlog", status: pending === 0 ? "pass" : pending <= 5 ? "warn" : "fail", detail: `${pending} request${pending === 1 ? "" : "s"} awaiting a human decision.` },
  ];
  const score = Math.round((checks.filter((c) => c.status === "pass").length / checks.length) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance Overview"
        subtitle="Governance effectiveness, recent policy breaches, and overall security health across every governed agent."
        actions={
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        }
      />

      {loading ? (
        <SkeletonCards count={4} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Evaluated Actions" value={counts.total} icon={Activity} tone="blue" hint={`${counts.allow} allowed · ${counts.approval_required} held`} />
            <MetricCard label="First-Pass Allow Rate" value={firstPass == null ? "—" : `${firstPass}%`} icon={Gauge} tone={firstPass == null ? "amber" : firstPass >= 70 ? "green" : firstPass >= 40 ? "amber" : "red"} hint="No human review needed." />
            <MetricCard label="Policy Breaches" value={counts.blocked} icon={Ban} tone="red" hint={`${recentBreaches} in the last 7 days`} />
            <MetricCard label="Active Passports" value={activeAgents.length} icon={ShieldCheck} tone="gold" hint={`${needsAttention} need attention`} />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Panel title="Governance Effectiveness" description="How the engine disposed of every evaluated action." icon={Gauge} className="xl:col-span-2">
              <EffectivenessPanel counts={counts} firstPass={firstPass} success={success} />
            </Panel>

            <Panel title="System Security Health" description="Derived from live passports, policies and the approval backlog." icon={ShieldCheck}>
              <HealthChecks checks={checks} score={score} />
            </Panel>
          </div>

          <Panel
            title="Recent Policy Breaches"
            description="Actions blocked by a policy or passport rule, and requests a human denied."
            icon={ScrollText}
            contentClassName="p-0"
          >
            <div className="px-5 pt-4">
              <BreachTable breaches={breaches} />
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}