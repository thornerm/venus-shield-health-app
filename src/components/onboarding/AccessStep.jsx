import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ShieldAlert } from "lucide-react";
import FormField from "./FormField";

export default function AccessStep({ form, set }) {
  return (
    <div className="space-y-4">
      <FormField
        label="Authorized Systems"
        required
        hint="Comma-separated. Any action aimed at a system not listed here is blocked by the passport."
      >
        <Input value={form.systems} onChange={(e) => set("systems", e.target.value)} placeholder="crm, billing" />
      </FormField>
      <FormField
        label="Data Permissions"
        hint="Comma-separated scope labels recorded on the passport, e.g. crm_read, crm_write"
      >
        <Input
          value={form.data_permissions}
          onChange={(e) => set("data_permissions", e.target.value)}
          placeholder="crm_read, crm_write"
        />
      </FormField>

      <FormField label="Linked Evidence" hint="One reference per line.">
        <Textarea aria-label="Linked Evidence" value={form.linked_evidence} onChange={(e) => set("linked_evidence", e.target.value)} rows={3} />
      </FormField>

      <div className="flex gap-2.5 rounded-xl border border-border bg-surface/40 p-3.5">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Keep this list as narrow as the agent needs. Every system you add widens the passport, and the
          approver reviews the full boundary before the agent can act.
        </p>
      </div>
    </div>
  );
}