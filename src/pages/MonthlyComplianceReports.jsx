import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import Panel from "@/components/Panel";
import SkeletonCards from "@/components/SkeletonCards";
import SkeletonRows from "@/components/SkeletonRows";
import CisoSummary from "@/components/reports/CisoSummary";
import MonthlyBreakdownTable from "@/components/reports/MonthlyBreakdownTable";
import FlaggedActionsTable from "@/components/reports/FlaggedActionsTable";
import { buildMonthlyReports } from "@/lib/reports";
import { fetchAll } from "@/lib/fetchAll";
import { RefreshCw, FileText } from "lucide-react";

const SELECT_CLASS =
  "h-9 rounded-md border border-input bg-transparent px-3 text-sm text-foreground transition-colors duration-200 focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export default function MonthlyComplianceReports() {
  const [actions, setActions] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState("");

  const load = async () => {
    setLoading(true);
    const [actionList, agentList] = await Promise.all([
      fetchAll(base44.entities.ActionRecord, {}, { sort: "-created_date" }),
      fetchAll(base44.entities.ShieldAgent),
    ]);
    setActions(actionList || []);
    setAgents(agentList || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const reports = useMemo(() => buildMonthlyReports(actions), [actions]);
  // A selected month that no longer exists falls back to the latest report.
  const activeKey = month && reports.some((r) => r.key === month) ? month : reports[0]?.key;
  const report = reports.find((r) => r.key === activeKey) || null;
  const activeAgents = agents.filter((a) => a.is_active !== false).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly Compliance Reports"
        subtitle={`ActionRecord activity summarised by calendar month, with a CISO summary of successful versus flagged actions. ${activeAgents} active agent${activeAgents === 1 ? "" : "s"} under governance.`}
        actions={
          <>
            {reports.length > 0 && (
              <select
                aria-label="Report month"
                value={activeKey}
                onChange={(e) => setMonth(e.target.value)}
                className={SELECT_CLASS}
              >
                {reports.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </select>
            )}
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </>
        }
      />

      {loading ? (
        <>
          <SkeletonCards count={4} />
          <Panel title="Report" icon={FileText} contentClassName="p-0">
            <SkeletonRows rows={6} />
          </Panel>
        </>
      ) : !report ? (
        <Panel title="No reports yet" icon={FileText}>
          <div className="py-10 text-center text-sm text-muted-foreground">
            Compliance reports appear once agents start acting. Register an agent and evaluate an action to open the first month.
          </div>
        </Panel>
      ) : (
        <>
          <CisoSummary report={report} monthName={report.label} />
          <MonthlyBreakdownTable reports={reports} activeKey={activeKey} />
          <FlaggedActionsTable actions={report.flaggedActions} monthName={report.label} />
        </>
      )}
    </div>
  );
}