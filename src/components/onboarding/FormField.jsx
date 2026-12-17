import { cloneElement, isValidElement, useId } from "react";
import { Label } from "@/components/ui/label";

/** Label + control + optional hint, shared by every onboarding step. */
export default function FormField({ label, hint, required, children }) {
  const generatedId = useId();
  const id = children?.props?.id || generatedId;
  const control = isValidElement(children) ? cloneElement(children, { id, "aria-required": required || undefined }) : children;
  return (
    <div>
      <Label htmlFor={id} className="text-sm">
        {label}
        {required && <span className="ml-0.5 text-blocked">*</span>}
      </Label>
      <div className="mt-1">{control}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}