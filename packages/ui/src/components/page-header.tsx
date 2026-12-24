import { cn } from "@invite-me/ui/lib/utils";
import type { ReactNode } from "react";

/**
 * One title per page. `breadcrumbs` sits above it on desktop; `actions` sit on the right and wrap
 * under the title on narrow screens. Pass `ceremony` when the title is
 * the couple's names: it is set larger.
 */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  ceremony,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: ReactNode;
  actions?: ReactNode;
  ceremony?: boolean;
  className?: string;
}) {
  return (
    <header className={cn("mb-8 grid gap-2", className)}>
      {breadcrumbs}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className={cn("font-ceremony text-balance tracking-[-0.025em]", ceremony ? "text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.9]" : "text-[clamp(2.5rem,5vw,4rem)] leading-[0.9]")}>{title}</h1>
          {description ? <p className="mt-2 text-lead text-text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
