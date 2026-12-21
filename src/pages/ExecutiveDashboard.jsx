import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import ExposureKpis from "@/components/executive/ExposureKpis";
import ExposureByRisk from "@/components/executive/ExposureByRisk";
import ExposureTrend from "@/components/executive/ExposureTrend";
import AgentExposureTable from "@/components/executive/AgentExposureTable";
import AgentRiskTrendChart from "@/components/executive/AgentRiskTrendChart";
import { fetchAll } from "@/lib/fetchAll";
import { agentExposureRows, exposureByRisk, exposureTotals } from "@/lib/exposure";
import { RefreshCw } from "lucide-react";

/**
 * Executive view of financial exposure across the agent fleet: the total
 * ceiling, how it splits by each agent's assessed risk, and how both move over
 * time. Every figure is derived from the registered passports and their
 * evaluated actions — nothing is entered here.
 */
export default function ExecutiveDashboard() {
  const [agents, setAgents] = useState([]);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [agentList, actionList] = await Promise.all([
      fetchAll(base44.entities.ShieldAgent),
      fetchAll(base44.entities.ActionRecord),
    ]);
    setAgents(agentList || []);
    setActions(actionList || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const rows = useMemo(() => agentExposureRows(agents, actions), [agents, actions]);
  const totals = useMemo(() => exposureTotals(rows), [rows]);
  const byRisk = useMemo(() => exposureByRisk(rows), [rows]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Exposure"
        subtitle="Total authorized financial exposure across every governed agent, broken down by risk score and tracked over time."
        actions={
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="vs-card h-[132px] animate-pulse bg-surface/40" />
          ))}
        </div>
      ) : (
        <>
          <ExposureKpis totals={totals} rows={rows} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ExposureByRisk data={byRisk} />
            <ExposureTrend agents={agents} actions={actions} />
          </div>

          <AgentRiskTrendChart agents={agents} actions={actions} />

          <AgentExposureTable rows={rows} />
        </>
      )}
    </div>
  );
}