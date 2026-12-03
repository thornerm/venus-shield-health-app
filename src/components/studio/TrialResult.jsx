import { AlertTriangle, CheckCircle2, FlaskConical, Layers, XCircle } from "lucide-react";
import { VerdictBadge } from "@/components/VerdictBadge";
import { FINANCIAL_LIMIT_MODES } from "@/lib/governance";

const REV_LABEL = { reversible: "Reversible", partially_reversible: "Partially reversible", irreversible: "Irreversible" };

/** Outcome of a trial run. Nothing here was persisted. */
export default function TrialResult({ result, expected }) {
  const matchesExpectation = expected ? result.decision === expected : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface/40 px-3.5 py-2.5">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <FlaskConical className="h-3.5 w-3.5 text-primary" /> Trial only — no audit record was written.
        </span>
        <VerdictBadge decision={result.decision} />
      </div>

      {matchesExpectation !== null && (
        <div
          className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm ${
            matchesExpectation ? "bg-allow/10 text-allow" : "bg-blocked/10 text-blocked"
          }`}
        >
          {matchesExpectation ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>
            {matchesExpectation
              ? "The engine returned the expected outcome. This rule behaves as intended."
              : `Expected ${expected.replace("_", " ")}, but the engine returned ${result.decision.replace("_", " ")}. Adjust the policy or passport before deployment.`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="vs-eyebrow">Blast radius</div>
          <div className="mt-1 font-heading text-lg font-semibold tabular-nums text-foreground">{result.blast_radius_score}/5</div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="vs-eyebrow">Reversibility</div>
          <div className="mt-1 text-sm font-medium text-foreground">{REV_LABEL[result.reversibility] || result.reversibility}</div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-3 text-sm">
        <div className="vs-eyebrow">Financial limit mode</div>
        <div className="mt-1 font-medium text-foreground">
          {FINANCIAL_LIMIT_MODES[result.financialLimitMode]?.label || result.financialLimitMode}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {FINANCIAL_LIMIT_MODES[result.financialLimitMode]?.description}
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-3">
        <div className="mb-2 flex items-center gap-1.5 vs-eyebrow">
          <Layers className="h-3.5 w-3.5" /> Matched policies ({result.policyMatches?.length || 0})
        </div>
        {result.policyMatches?.length ? (
          <div className="space-y-1.5">
            {result.policyMatches.map((m, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-md border border-border bg-background/40 px-2.5 py-1.5 text-xs">
                <span className="font-medium text-foreground">
                  {m.name} <span className="text-muted-foreground">(priority {m.priority})</span>
                </span>
                <VerdictBadge decision={m.required_decision} />
              </div>
            ))}
            <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
              Conflict rule applied: blocked &gt; approval required &gt; allow. Decisive policy:{" "}
              <span className="font-medium text-foreground">{result.decisivePolicy?.name || "none"}</span>.
            </p>
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            No explicit policy matched. The passport boundary alone produced this verdict.
          </p>
        )}
      </div>

      {result.autonomyDowngraded && (
        <div className="flex items-start gap-2 rounded-xl bg-blocked/10 px-3.5 py-2.5 text-sm text-blocked">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            This verdict would ratchet autonomy <span className="font-medium capitalize">{result.previousAutonomy}</span> →{" "}
            <span className="font-medium capitalize">{result.newAutonomy}</span> in production. The trial changed nothing.
          </span>
        </div>
      )}

      <div>
        <div className="mb-2 text-sm font-semibold text-foreground">Reasoning trace</div>
        <ol className="vs-scroll max-h-72 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-background/50 p-3">
          {(result.reasons || []).map((reason, i) => (
            <li key={i} className="font-mono text-[11px] leading-relaxed text-muted-foreground">{reason}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}