import PageHeader from "@/components/PageHeader";
import AdvisorChat from "@/components/advisor/AdvisorChat";

const SUGGESTIONS = [
  "Explain what each of my active policies enforces.",
  "Do my current policies meet our compliance requirements?",
  "Where are the gaps in policy coverage for my registered agents?",
];

export default function PolicyAdvisor() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Policy Advisor"
        subtitle="Explains what each ShieldPolicy enforces and reviews your configuration against compliance requirements."
      />
      <AdvisorChat
        agentName="policy_compliance_advisor"
        railLabel="Reviews"
        suggestions={SUGGESTIONS}
        emptyTitle="Ask about your policy configuration"
        emptyBody="The advisor reads your ShieldPolicy records and explains each rule, then checks the set against oversight, prohibition, scoping and coverage requirements. It never changes a policy."
      />
    </div>
  );
}