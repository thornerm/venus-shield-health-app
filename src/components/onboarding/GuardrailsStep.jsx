import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { AUTONOMY_DEFINITIONS, FINANCIAL_LIMIT_MODES } from "@/lib/governance";
import { cn } from "@/lib/utils";
import FormField from "./FormField";

const AUTONOMY_KEYS = ["full", "standard", "restricted"];
const FIN_MODE_KEYS = ["approval_threshold", "hard_cap"];

export default function GuardrailsStep({ form, set }) {
  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 text-sm font-medium">
          Autonomy Level <span className="text-blocked">*</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {AUTONOMY_KEYS.map((key) => {
            const selected = form.autonomy_level === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => set("autonomy_level", key)}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors duration-200",
                  selected ? "border-primary/60 bg-primary/10" : "border-border bg-card hover:border-primary/30"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold capitalize text-foreground">{key}</span>
                  {selected && <Check className="h-4 w-4 text-primary" />}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{AUTONOMY_DEFINITIONS[key]}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Financial Limit (USD)" required hint="Enter 0 for a zero-dollar limit.">
          <Input
            aria-label="Financial Limit (USD)"
            type="number"
            min="0"
            step="0.01"
            value={form.financial_limit_usd}
            onChange={(e) => set("financial_limit_usd", e.target.value)}
          />
        </FormField>
        <FormField label="Financial Limit Mode">
          <select
            value={form.financial_limit_mode}
            onChange={(e) => set("financial_limit_mode", e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {FIN_MODE_KEYS.map((key) => (
              <option key={key} value={key}>
                {FINANCIAL_LIMIT_MODES[key].label}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        {FINANCIAL_LIMIT_MODES[form.financial_limit_mode].description}
      </p>

      <FormField label="Prohibited Actions" hint="Comma-separated action types this agent must never perform.">
        <Input
          value={form.prohibited_actions}
          onChange={(e) => set("prohibited_actions", e.target.value)}
          placeholder="export_database"
        />
      </FormField>
    </div>
  );
}