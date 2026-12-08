import { Link } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import AdvisorChat from "@/components/advisor/AdvisorChat";
import { Button } from "@/components/ui/button";

const SUGGESTIONS = [
  "Review my pending approval requests, most urgent first.",
  "Should I approve the latest agent passport request?",
  "Which pending requests are missing evidence or look risky?",
];

export default function ApprovalAdvisor() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Approval Advisor"
        subtitle="Works through your active agent approval requests and recommends a decision for each, with the evidence behind it."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/approval-queue">Open Approval Queue</Link>
          </Button>
        }
      />
      <AdvisorChat
        agentName="approval_review_advisor"
        railLabel="Reviews"
        suggestions={SUGGESTIONS}
        emptyTitle="Review your approval queue"
        emptyBody="The advisor reads your pending requests against the policies and passports they touch, flags risk and missing evidence, then recommends approve, deny, or request more information. Decisions are still recorded by you in the Approval Queue."
      />
    </div>
  );
}