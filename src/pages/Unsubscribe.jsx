import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, MailCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import VenusShieldLogo from "@/components/brand/VenusShieldLogo";
import { cn } from "@/lib/utils";

const CONFIRMED = {
  title: "You're unsubscribed",
  body: "You will not receive marketing emails from Venus Shield anymore. Transactional emails such as receipts and password resets will still arrive.",
};

const COPY = {
  loading: {
    title: "Updating your preferences",
    body: "One moment while we process your request.",
  },
  invalid: {
    title: "This unsubscribe link is invalid",
    body: "The link may be incomplete or invalid. Open the most recent email from us and use the unsubscribe link at the bottom of it.",
  },
  error: {
    title: "We could not process that request",
    body: "We couldn't confirm your request. Please try again.",
  },
};

/** The web editor frames this page and the native editor loads a preview host. */
function isEditorPreview() {
  return window.self !== window.top || /^preview(-sandbox)?--/.test(window.location.hostname);
}

export default function Unsubscribe() {
  const [status, setStatus] = useState("loading");
  const started = useRef(false);

  async function submit() {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!token) {
      setStatus(isEditorPreview() ? "preview" : "invalid");
      return;
    }
    setStatus("loading");
    try {
      const res = await fetch("/api/app-emails/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (res.ok) setStatus("unsubscribed");
      else if (res.status === 400) setStatus("invalid");
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    submit();
  }, []);

  const confirmed = status === "unsubscribed" || status === "preview";
  const copy = confirmed ? CONFIRMED : COPY[status];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between gap-3">
          <VenusShieldLogo size="md" />
          {status === "preview" && (
            <span className="rounded-md border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
              Preview
            </span>
          )}
        </div>

        <div className="vs-card overflow-hidden" aria-live="polite">
          <div className="flex items-center gap-3 border-b border-border bg-gradient-to-r from-primary/[0.07] via-primary/[0.02] to-transparent px-6 py-5">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-md",
                confirmed && "bg-allow/10 text-allow",
                status === "loading" && "bg-primary/10 text-primary",
                !confirmed && status !== "loading" && "bg-blocked/10 text-blocked"
              )}
            >
              {confirmed && <MailCheck className="h-5 w-5" />}
              {status === "loading" && <Loader2 className="h-5 w-5 animate-spin" />}
              {!confirmed && status !== "loading" && <AlertTriangle className="h-5 w-5" />}
            </span>
            <h1 className="font-heading text-lg font-semibold leading-snug text-foreground">{copy.title}</h1>
          </div>
          <div className="px-6 py-5">
            <p className="text-sm leading-relaxed text-muted-foreground">{copy.body}</p>
            {status === "error" && (
              <Button className="mt-5 w-full" onClick={submit}>
                <RefreshCw className="h-4 w-4" /> Try again
              </Button>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] uppercase tracking-[0.18em] text-muted-foreground/70">
          Venus Shield · Control Before Action
        </p>
      </div>
    </main>
  );
}