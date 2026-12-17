import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import ConversationRail from "@/components/advisor/ConversationRail";
import MessageBubble from "@/components/advisor/MessageBubble";
import Composer from "@/components/advisor/Composer";
import { Sparkles, Loader2 } from "lucide-react";

/**
 * Reusable conversation surface for an in-app advisor agent: conversation
 * rail, streamed messages with tool calls, and a composer.
 */
export default function AdvisorChat({ agentName, suggestions = [], emptyTitle, emptyBody, railLabel }) {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const messageAreaRef = useRef(null);
  const pendingRef = useRef(null);

  const loadConversations = async () => {
    const list = await base44.agents.listConversations({ agent_name: agentName });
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
  }, [agentName]);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return undefined;
    }
    let cancelled = false;
    let receivedUpdate = false;
    const showMessages = (items) => {
      const pending = pendingRef.current;
      if (pending?.conversationId === activeId) {
        const recorded = items.slice(pending.baseCount).some((message) => message.role === "user" && message.content === pending.message.content);
        if (recorded) {
          pending.confirmed = true;
          if (pending.sent) pendingRef.current = null;
        } else {
          setMessages([...items, pending.message]);
          return;
        }
      }
      setMessages(items);
    };
    (async () => {
      const conv = await base44.agents.getConversation(activeId);
      if (!cancelled && !receivedUpdate) showMessages(conv?.messages || []);
    })();
    const unsubscribe = base44.agents.subscribeToConversation(activeId, (data) => {
      if (data?.messages) {
        receivedUpdate = true;
        showMessages(data.messages);
      }
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeId]);

  useEffect(() => {
    const area = messageAreaRef.current;
    if (area) area.scrollTop = area.scrollHeight;
  }, [messages]);

  const send = async (text) => {
    const content = text.trim();
    if (!content || sending) return false;
    setSending(true);
    setSendError("");
    const pendingMessage = { role: "user", content };
    let pending = null;
    try {
      let conv = conversations.find((c) => c.id === activeId);
      if (!conv) {
        conv = await base44.agents.createConversation({
          agent_name: agentName,
          metadata: { name: content.slice(0, 60), description: content.slice(0, 120) },
        });
      }
      pending = { conversationId: conv.id, message: pendingMessage, baseCount: activeId === conv.id ? messages.length : 0, sent: false, confirmed: false };
      pendingRef.current = pending;
      if (activeId !== conv.id) setActiveId(conv.id);
      setMessages((prev) => [...prev, pendingMessage]);
      await base44.agents.addMessage(conv, { role: "user", content });
      pending.sent = true;
      if (pending.confirmed && pendingRef.current === pending) pendingRef.current = null;
      loadConversations().catch(() => setSendError("Your message was sent, but the conversation list could not be refreshed."));
      return true;
    } catch (error) {
      if (pending?.confirmed) {
        if (pendingRef.current === pending) pendingRef.current = null;
        setSendError("Your reply was recorded, but the advisor response could not be confirmed.");
        return true;
      }
      if (pendingRef.current === pending) pendingRef.current = null;
      setMessages((prev) => prev.filter((message) => message !== pendingMessage));
      setSendError(error?.response?.data?.error || error?.message || "Message could not be sent. Your reply is still in the box.");
      return false;
    } finally {
      setSending(false);
    }
  };

  const startNew = () => {
    pendingRef.current = null;
    setActiveId(null);
    setMessages([]);
    setSendError("");
  };

  const awaitingReply =
    sending || (messages.length > 0 && messages[messages.length - 1].role === "user");
  const isEmpty = !loading && messages.length === 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <ConversationRail
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={startNew}
        loading={loading}
        label={railLabel}
      />

      <section className="vs-card flex min-h-[560px] flex-col overflow-hidden">
        <div ref={messageAreaRef} className="vs-scroll max-h-[62vh] min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {isEmpty ? (
            <div className="flex h-full flex-col items-center justify-center px-2 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/12">
                <Sparkles className="h-5 w-5 text-primary" />
              </span>
              <h2 className="mt-3 font-heading text-[15px] font-semibold text-foreground">{emptyTitle}</h2>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{emptyBody}</p>
              {suggestions.length > 0 && (
                <div className="mt-4 flex w-full max-w-md flex-col gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-md border border-border bg-surface/60 px-3 py-2 text-left text-[13px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            messages.map((m, i) => <MessageBubble key={m.id || i} message={m} />)
          )}

          {awaitingReply && (
            <div className="flex items-center gap-2 pl-8 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Working through your configuration...
            </div>
          )}
        </div>

        {sendError && <p role="alert" className="border-t border-border px-4 py-2 text-sm text-blocked">{sendError}</p>}
        <Composer onSend={send} disabled={awaitingReply} />
      </section>
    </div>
  );
}