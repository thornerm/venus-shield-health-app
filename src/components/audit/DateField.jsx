import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const CONTROL = "h-9 w-[150px] rounded-md border border-input bg-surface/50 px-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

/**
 * Turns what a person actually types into an ISO date (YYYY-MM-DD).
 * Accepts YYYY-MM-DD, YYYY/MM/DD, MM/DD/YYYY, MM-DD-YYYY and 8 bare digits.
 * Returns "" for empty input and null when the value is not a real date.
 */
export function normalizeDateInput(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  let y;
  let mo;
  let d;
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) {
    y = Number(m[1]); mo = Number(m[2]); d = Number(m[3]);
  } else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/))) {
    mo = Number(m[1]); d = Number(m[2]); y = Number(m[3]);
    if (m[3].length === 2) y += 2000;
  } else if ((m = s.match(/^(\d{2})(\d{2})(\d{4})$/))) {
    mo = Number(m[1]); d = Number(m[2]); y = Number(m[3]);
  } else {
    return null;
  }
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default function DateField({ label, value, onChange }) {
  const [draft, setDraft] = useState(value || "");
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(value || "");
    setError("");
  }, [value]);

  const commit = () => {
    if (draft.trim() === "") {
      setError("");
      onChange("");
      return;
    }
    const next = normalizeDateInput(draft);
    if (next === null) {
      setError("Enter a real date, e.g. 2026-10-13");
      return;
    }
    setError("");
    setDraft(next);
    onChange(next);
  };

  return (
    <label className="flex flex-col gap-1">
      <span className="vs-eyebrow">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        aria-invalid={Boolean(error)}
        placeholder="YYYY-MM-DD"
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          if (error) setError("");
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        className={cn(CONTROL, error && "border-blocked focus-visible:border-blocked")}
      />
      {error && <span className="text-[10px] leading-tight text-blocked">{error}</span>}
    </label>
  );
}