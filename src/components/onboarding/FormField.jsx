import { Label } from "@/components/ui/label";

/** Label + control + optional hint, shared by every onboarding step. */
export default function FormField({ label, hint, required, children }) {
  return (
    <div>
      <Label className="text-sm">
        {label}
        {required && <span className="ml-0.5 text-blocked">*</span>}
      </Label>
      <div className="mt-1">{children}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}