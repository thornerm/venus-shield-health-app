import { cn } from "@/lib/utils";

/**
 * Shared surface panel — the card shell used across every redesigned screen.
 */
export default function Panel({ title, description, action, icon: Icon, className, contentClassName, children }) {
  return (
    <section className={cn("vs-card flex flex-col overflow-hidden", className)}>
      {(title || action) && (
        <header className="relative flex items-start justify-between gap-4 border-b border-border bg-gradient-to-r from-primary/[0.07] via-primary/[0.02] to-transparent px-5 py-4 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-primary/40 before:via-primary/10 before:to-transparent">
          <div className="flex min-w-0 items-start gap-3">
            {Icon && (
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-primary/25 bg-gradient-to-br from-primary/20 to-primary/5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <Icon className="h-[18px] w-[18px] text-primary" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate font-heading text-[15px] font-semibold leading-tight tracking-[-0.01em] text-foreground">
                {title}
              </h2>
              {description && (
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-muted-foreground">{description}</p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={cn("min-h-0 flex-1 p-4 text-sm leading-relaxed text-foreground/90 sm:p-5", contentClassName)}>
        {children}
      </div>
    </section>
  );
}