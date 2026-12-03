import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import ActiveRulesPanel from "@/components/studio/ActiveRulesPanel";
import TrialResult from "@/components/studio/TrialResult";
import { AlertTriangle, FlaskConical, Layers, Play } from "lucide-react";

const SELECT_CLS = "mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

export default function GovernanceStudio() {
  const [agents, setAgents] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [agentId, setAgentId] = useState("");
  const [actionType, setActionType] = useState("issue_refund");
  const [targetSystem, setTargetSystem] = useState("billing");
  const [amount, setAmount] = useState(0);
  const [blastRadius, setBlastRadius] = useState("");
  const [reversibility, setReversibility] = useState("");
  const [paramsText, setParamsText] = useState("{}");
  const [expected, setExpected] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rulesLoading, setRulesLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.ShieldAgent.filter({ is_active: true }),
      base44.entities.ShieldPolicy.filter({ is_active: true }),
    ]).then(([agentList, policyList]) => {
      setAgents(agentList || []);
      setPolicies((policyList || []).sort((a, b) => (b.priority || 0) - (a.priority || 0)));
      if (agentList?.[0]) setAgentId(agentList[0].agent_id);
      setRulesLoading(false);
    });
  }, []);

  const runTrial = async () => {
    setError("");
    setResult(null);
    let params = {};
    try {
      params = JSON.parse(paramsText || "{}");
    } catch {
      setError("Parameters must be valid JSON.");
      return;
    }
    if (!agentId || !actionType.trim() || !targetSystem.trim()) {
      setError("Agent, action type and target system are required.");
      return;
    }
    setLoading(true);
    try {
      const res = await base44.functions.invoke("evaluate-dry-run", {
        agent_id: agentId,
        action_type: actionType.trim(),
        target_system: targetSystem.trim(),
        amount_usd: Number(amount) || 0,
        params,
        blast_radius_score: blastRadius === "" ? undefined : Number(blastRadius),
        reversibility: reversibility || undefined,
      });
      if (res?.data?.error) setError(res.data.error);
      else setResult(res.data);
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || "Trial evaluation failed.");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Governance Studio"
        subtitle="Run trial inputs against the live rule set and validate the outcome before a policy or passport change ships. Trials write nothing."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Panel title="Trial Input" description="Same engine as production enforcement, without side effects." icon={FlaskConical} className="xl:col-span-2">
          <div className="space-y-4">
            <div>
              <Label htmlFor="agent">Agent</Label>
              <select id="agent" value={agentId} onChange={(e) => setAgentId(e.target.value)} className={SELECT_CLS}>
                {agents.length === 0 && <option value="">No active passports</option>}
                {agents.map((a) => (
                  <option key={a.id} value={a.agent_id}>{a.name} ({a.agent_id})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="action">Action Type</Label>
                <Input id="action" value={actionType} onChange={(e) => setActionType(e.target.value)} className="mt-1" placeholder="issue_refund" />
              </div>
              <div>
                <Label htmlFor="target">Target System</Label>
                <Input id="target" value={targetSystem} onChange={(e) => setTargetSystem(e.target.value)} className="mt-1" placeholder="billing" />
              </div>
            </div>

            <div>
              <Label htmlFor="amount">Amount (USD)</Label>
              <Input id="amount" type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="blast">Blast Radius</Label>
                <select id="blast" value={blastRadius} onChange={(e) => setBlastRadius(e.target.value)} className={SELECT_CLS}>
                  <option value="">Auto-assess</option>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="rev">Reversibility</Label>
                <select id="rev" value={reversibility} onChange={(e) => setReversibility(e.target.value)} className={SELECT_CLS}>
                  <option value="">Auto-assess</option>
                  <option value="reversible">Reversible</option>
                  <option value="partially_reversible">Partially reversible</option>
                  <option value="irreversible">Irreversible</option>
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="params">Parameters (JSON)</Label>
              <Textarea id="params" value={paramsText} onChange={(e) => setParamsText(e.target.value)} rows={4} className="mt-1 font-mono text-xs" />
            </div>

            <div>
              <Label htmlFor="expected">Expected Outcome (optional)</Label>
              <select id="expected" value={expected} onChange={(e) => setExpected(e.target.value)} className={SELECT_CLS}>
                <option value="">Just show the verdict</option>
                <option value="allow">Allow</option>
                <option value="approval_required">Approval required</option>
                <option value="blocked">Blocked</option>
              </select>
              <p className="mt-1 text-xs text-muted-foreground">Set an expectation and the studio flags a mismatch.</p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-blocked/10 px-3.5 py-2.5 text-sm text-blocked">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{error}
              </div>
            )}

            <Button onClick={runTrial} disabled={loading || !agents.length} className="w-full">
              <Play className="mr-2 h-4 w-4" /> {loading ? "Running trial…" : "Run trial"}
            </Button>
          </div>
        </Panel>

        <Panel title="Trial Outcome" description="Verdict, matched policies and the full reasoning trace." icon={FlaskConical} className="xl:col-span-3">
          {result ? (
            <TrialResult result={result} expected={expected} />
          ) : (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center text-sm text-muted-foreground">
              <FlaskConical className="mb-2 h-8 w-8 opacity-40" />
              Run a trial to see how the current rules would decide it. Nothing is recorded in the audit trail.
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Active Rules Under Test"
        description={`${policies.length} active polic${policies.length === 1 ? "y" : "ies"}, highest priority first.`}
        icon={Layers}
      >
        {rulesLoading ? (
          <div className="py-6 text-center text-sm text-muted-foreground">Loading rules…</div>
        ) : (
          <ActiveRulesPanel policies={policies} />
        )}
      </Panel>
    </div>
  );
}