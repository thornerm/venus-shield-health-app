import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import ConversationRail from "@/components/advisor/ConversationRail";
import MessageBubble from "@/components/advisor/MessageBubble";
import Composer from "@/components/advisor/Composer";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, MessageSquarePlus } from "lucide-react";

const AGENT = "policy_compliance_advisor";

const SUGGESTIONS = [
  "Explain what each of my active policies enforces.",
  "Do my current policies meet our compliance requirements?",
  "Where are the gaps in policy coverage for my registered agents?",
];

export default function PolicyAdvisor() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const loadConversations = async () => {
    const list = await base44.agents.listConversations({ agent_name: AGENT });
    const sorted = [...(list || [])].sort(
      (a, b) => new Date(b.updated_date || 0) - new Date(a.updated_date || 0)
    );
    setConversations(sorted);
    return sorted;
  };

  useEffect(() => {
    (async () => {
      try {
        const list = await loadConversations();
        if (list.length > 0) setActiveId(list[0].id);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      const conv = await base44.agents.getConversation(activeId);
      if (!cancelled) setMessages(conv?.messages || []);
    })();
    const unsubscribe = base44.agents.subscribeToConversation(activeId, (data) => {
      if (data?.messages) setMessages(data.messages);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const send = async (text) => {
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      let conv = conversations.find((c) => c.id === activeId);
      if (!conv) {
        conv = await base44.agents.createConversation({
          agent_name: AGENT,
          metadata: { name: content.slice(0, 60), description: content.slice(0, 120) },
        });
        setActiveId(conv.id);
      }
      setMessages((prev) => [...prev, { role: "user", content }]);
      await base44.agents.addMessage(conv, { role: "user", content });
      await loadConversations();
    } finally {
      setSending(false);
    }
  };

  const startNew = () => {
    setActiveId(null);
    setMessages([]);
  };

  const awaitingReply =
    sending || (messages.length > 0 && messages[messages.length - 1].role === "user");
  const isEmpty = !loading && messages.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Policy Advisor"
        subtitle="Explains what each ShieldPolicy enforces and reviews your configuration against compliance requirements."
        actions={
          <Button variant="outline" size="sm" onClick={startNew}>
            <MessageSquarePlus className="h-4 w-4" />
            New review
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <ConversationRail
          conversations={conversations}
          activeId={activeId}
          onSelect={setActiveId}
          onNew={startNew}
          loading={loading}
        />

        <section className="vs-card flex min-h-[560px] flex-col overflow-hidden">
          <div className="vs-scroll flex-1 space-y-4 overflow-y-auto p-4 lg:max-h-[62vh]">
            {isEmpty ? (
              <div className="flex h-full flex-col items-center justify-center px-2 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/12">
                  <Sparkles className="h-5 w-5 text-primary" />
                </span>
                <h2 className="mt-3 font-heading text-[15px] font-semibold text-foreground">
                  Ask about your policy configuration
                </h2>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                  The advisor reads your ShieldPolicy records and explains each rule, then checks the set against
                  oversight, prohibition, scoping and coverage requirements. It never changes a policy.
                </p>
                <div className="mt-4 flex w-full max-w-md flex-col gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-md border border-border bg-surface/60 px-3 py-2 text-left text-[13px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => <MessageBubble key={m.id || i} message={m} />)
            )}

            {awaitingReply && (
              <div className="flex items-center gap-2 pl-8 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Reviewing your configuration...
              </div>
            )}
            <div ref={endRef} />
          </div>

          <Composer onSend={send} disabled={awaitingReply} />
        </section>
      </div>
    </div>
  );
}