import { useId, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

export default function AgentActiveControl({ agent, onUpdated }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = async (isActive) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await base44.functions.invoke("set-agent-active", {
        agent_record_id: agent.id, is_active: isActive,
      });
      if (data.error) throw new Error(data.error);
      await onUpdated(data);
    } catch (err) {
      setError(err?.response?.data?.error || err.message || "Could not save active status.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="max-w-xs space-y-1" onClick={(event) => event.stopPropagation()}>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="cursor-pointer text-xs font-medium text-foreground">Active</label>
        <Switch id={id} checked={agent.is_active !== false} onCheckedChange={change}
          disabled={busy} aria-label={`Active status for ${agent.name}`} aria-describedby={error ? `${id}-error` : undefined} />
        <span aria-live="polite" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          {busy ? <><Loader2 className="h-3 w-3 animate-spin" />Saving…</> : agent.is_active !== false ? "On" : "Off"}
        </span>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-blocked">{error}</p>}
    </div>
  );
}