import PageHeader from "@/components/PageHeader";
import AdvisorChat from "@/components/advisor/AdvisorChat";

const SUGGESTIONS = [
  "Walk me through configuring a new agent.",
  "Which policies would govern an agent that can issue refunds in billing?",
  "What autonomy level should a support triage agent have?",
];

export default function AgentConfigurator() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Agent Setup Advisor"
        subtitle="Configure a new agent passport with an advisor that also maps the security policies governing it."
      />
      <AdvisorChat
        agentName="agent_setup_advisor"
        railLabel="Setups"
        suggestions={SUGGESTIONS}
        emptyTitle="Configure a new agent"
        emptyBody="The advisor collects the passport fields, validates them, and creates the agent record once you confirm. It then lists the policies that will govern the agent and any coverage gaps, but never changes a policy itself."
      />
    </div>
  );
}