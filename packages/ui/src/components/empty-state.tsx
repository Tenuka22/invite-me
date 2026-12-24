import { cn } from "@invite-me/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Moonstone } from "./moonstone";

/**
 * Nothing here yet, or something went wrong: say what happened and offer the next step.
 * `moonstone` replaces the icon with the ceremonial ornament (at most one per screen); `art`
 * takes any other decorative picture instead.
 * `align="start"` left-aligns it inside wide desktop panels.
 */
export function EmptyState({
  icon: Icon,
  moonstone,
  art,
  title,
  description,
  action,
  secondaryAction,
  align = "center",
  className,
}: {
  icon?: LucideIcon;
  moonstone?: boolean;
  art?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  align?: "center" | "start";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid gap-3 rounded-lg border border-border bg-surface px-6 py-10",
        align === "center" ? "justify-items-center text-center" : "justify-items-start text-left",
        className,
      )}
    >
      {art ?? (moonstone ? <Moonstone size={112} /> : Icon ? <Icon className="size-8 text-text-muted" strokeWidth={1.75} aria-hidden /> : null)}
      <h2 className="font-ceremony text-display leading-none tracking-[-0.02em] text-text">{title}</h2>
      {description ? <p className="max-w-[52ch] text-body text-text-muted">{description}</p> : null}
      {action || secondaryAction ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
