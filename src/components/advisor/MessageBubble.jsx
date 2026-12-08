import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, ChevronDown, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const FAILED = ["failed", "error"];
const PENDING = ["pending", "running", "in_progress"];

function parseMaybe(value) {
  if (value == null) return null;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function pretty(value) {
  const parsed = parseMaybe(value);
  if (parsed == null) return "";
  return typeof parsed === "string" ? parsed : JSON.stringify(parsed, null, 2);
}

function ToolCall({ toolCall }) {
  const [open, setOpen] = useState(false);
  const projection = toolCall.display_projection || {};
  const status = String(toolCall.status || "").toLowerCase();
  const failed = FAILED.includes(status) || /error|failed/i.test(pretty(toolCall.results));
  const pending = PENDING.includes(status);
  const label = failed
    ? projection.error_label || "Lookup failed"
    : pending
    ? projection.active_label || "Reading records"
    : projection.label || (toolCall.name || "Lookup").replace(/_/g, " ");

  const params = pretty(toolCall.arguments_string);
  const results = pretty(toolCall.results);
  const canExpand = !projection.hide_details && !projection.details_redacted && Boolean(params || results);

  return (
    <div className="mt-2 rounded-md border border-border bg-surface/60 px-2.5 py-1.5 text-[11px]">
      <button
        type="button"
        onClick={() => canExpand && setOpen((o) => !o)}
        className={cn("flex w-full items-center gap-1.5 text-left", canExpand && "cursor-pointer")}
      >
        {pending ? (
          <Loader2 className="h-3 w-3 shrink-0 animate-spin text-muted-foreground" />
        ) : failed ? (
          <XCircle className="h-3 w-3 shrink-0 text-blocked" />
        ) : (
          <CheckCircle2 className="h-3 w-3 shrink-0 text-allow" />
        )}
        <span className="flex-1 truncate capitalize text-muted-foreground">{label}</span>
        {canExpand && <ChevronDown className={cn("h-3 w-3 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />}
      </button>
      {open && canExpand && (
        <div className="mt-1.5 space-y-1.5">
          {params && (
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">Parameters</div>
              <pre className="vs-scroll mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-[10px] text-muted-foreground">{params}</pre>
            </div>
          )}
          {results && (
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">Result</div>
              <pre className="vs-scroll mt-1 max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-[10px] text-muted-foreground">{results}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-lg rounded-br-sm bg-primary/12 px-3.5 py-2.5 text-[13px] leading-relaxed text-foreground">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/12">
        <Bot className="h-3.5 w-3.5 text-primary" />
      </span>
      <div className="min-w-0 max-w-[92%] rounded-lg rounded-tl-sm border border-border bg-card px-3.5 py-2.5 text-[13px] leading-relaxed text-foreground">
        {message.content ? (
          <div className="space-y-2 [&_a]:text-primary [&_a]:underline [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px] [&_h1]:text-[15px] [&_h1]:font-semibold [&_h2]:text-[14px] [&_h2]:font-semibold [&_h3]:text-[13px] [&_h3]:font-semibold [&_li]:ml-4 [&_li]:list-disc [&_li]:marker:text-muted-foreground [&_ol_li]:list-decimal [&_p]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-foreground">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        ) : null}
        {message.tool_calls?.map((toolCall, idx) => <ToolCall key={idx} toolCall={toolCall} />)}
      </div>
    </div>
  );
}