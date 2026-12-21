import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import TabBar from "@/components/TabBar";
import PolicyOverview from "@/components/policies/PolicyOverview";
import PolicyBlockLog from "@/components/policies/PolicyBlockLog";
import { ArrowLeft } from "lucide-react";

export default function PolicyDetails() {
  const { id } = useParams();
  const [policy, setPolicy] = useState(null);
  const [decisions, setDecisions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("overview");
  const [blocks, setBlocks] = useState([]);
  const [blocksCount, setBlocksCount] = useState(null);
  const [blocksLoading, setBlocksLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    base44.entities.ShieldPolicy.get(id)
      .then(async (p) => {
        setPolicy(p);
        const n = await base44.entities.ActionRecord.count({ policy_matched_name: p.name });
        setDecisions(n ?? 0);

        // Every action this policy actually stopped: the record names it as the
        // decisive policy, so the block is attributable to this rule.
        const blockedQuery = { decision: "blocked", policy_matched_name: p.name };
        const [blockCount, blockPage] = await Promise.all([
          base44.entities.ActionRecord.count(blockedQuery),
          base44.entities.ActionRecord.filter(blockedQuery, { sort: "-created_date", limit: 50 }),
        ]);
        setBlocksCount(blockCount ?? 0);
        setBlocks(Array.isArray(blockPage) ? blockPage : blockPage?.items || []);
      })
      .catch((e) => setError(e?.message || "Policy not found."))
      .finally(() => {
        setLoading(false);
        setBlocksLoading(false);
      });
  }, [id]);

  if (loading) return <div className="py-16 text-center text-sm text-muted-foreground">Loading policy…</div>;
  if (error || !policy) {
    return (
      <div className="space-y-4">
        <Link to="/policy-manager"><Button variant="ghost" size="sm"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Policies</Button></Link>
        <div className="py-16 text-center text-sm text-muted-foreground">{error || "Policy not found."}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={policy.name}
        subtitle={policy.description || "No description recorded for this policy."}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/policy-manager"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Policies</Link>
          </Button>
        }
      />

      <TabBar
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "blocks", label: "Blocked Actions", count: blocksCount ?? undefined },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "blocks" ? (
        <PolicyBlockLog records={blocks} loading={blocksLoading} count={blocksCount} />
      ) : (
        <PolicyOverview policy={policy} decisions={decisions} />
      )}
    </div>
  );
}