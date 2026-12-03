import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import FormField from "./FormField";

export default function IdentityStep({ form, set }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Agent ID" required hint="Stable runtime identifier, e.g. sales-agent">
          <Input value={form.agent_id} onChange={(e) => set("agent_id", e.target.value)} placeholder="sales-agent" />
        </FormField>
        <FormField label="Agent Name" required>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Sales Agent" />
        </FormField>
        <FormField label="Owner Name" required>
          <Input value={form.owner_name} onChange={(e) => set("owner_name", e.target.value)} />
        </FormField>
        <FormField label="Owner Email" required>
          <Input type="email" value={form.owner_email} onChange={(e) => set("owner_email", e.target.value)} />
        </FormField>
      </div>
      <FormField label="Purpose" required hint="What this agent is for. Shown to the approver alongside the requested boundary.">
        <Textarea
          value={form.purpose}
          onChange={(e) => set("purpose", e.target.value)}
          rows={3}
          placeholder="Manage sales pipeline and CRM deal stages"
        />
      </FormField>
    </div>
  );
}