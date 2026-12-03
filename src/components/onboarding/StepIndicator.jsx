import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Progress rail for the onboarding wizard. */
export default function StepIndicator({ steps, current }) {
  return (
    <ol className="flex flex-wrap items-center gap-y-2">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step} className="flex items-center">
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : done
                    ? "border-allow/40 bg-allow/10 text-allow"
                    : "border-border bg-card text-muted-foreground"
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={cn("ml-2 whitespace-nowrap text-xs font-medium", active ? "text-foreground" : "text-muted-foreground")}>
              {step}
            </span>
            {i < steps.length - 1 && <span className="mx-3 hidden h-px w-6 bg-border sm:block" />}
          </li>
        );
      })}
    </ol>
  );
}