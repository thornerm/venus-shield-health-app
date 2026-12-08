import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MessageSquarePlus, MessagesSquare } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

function title(conv) {
  return conv?.metadata?.name || "Policy review";
}

function when(conv) {
  const d = new Date(conv?.updated_date || conv?.created_date || 0);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function ConversationRail({ conversations, activeId, onSelect, onNew, loading, label = "Conversations" }) {
  return (
    <aside className="vs-card flex max-h-56 flex-col overflow-hidden lg:max-h-none">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-3">
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <MessagesSquare className="h-3.5 w-3.5" />
          {label}
        </span>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onNew} aria-label="Start a new review">
          <MessageSquarePlus className="h-4 w-4" />
        </Button>
      </div>

      <div className="vs-scroll flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="space-y-2 p-1">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : conversations.length === 0 ? (
          <p className="px-2 py-3 text-xs leading-relaxed text-muted-foreground">
            No reviews yet. Ask a question to start one.
          </p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => onSelect(c.id)}
                  className={cn(
                    "w-full rounded-md px-2.5 py-2 text-left transition-colors",
                    c.id === activeId ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <span className="block truncate text-[13px] font-medium">{title(c)}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground/80">{when(c)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}