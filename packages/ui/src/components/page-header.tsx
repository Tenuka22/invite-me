import { cn } from "@invite-me/ui/lib/utils";
import type { ReactNode } from "react";

/**
 * One title per page. `breadcrumbs` sits above it on desktop; `actions` sit on the right and wrap
 * under the title on narrow screens. The title is UI text (Yaldevi); pass `ceremony` when the title
 * is the couple's names, which are the invitation's own words.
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
    <header className={cn("mb-8 grid gap-3", className)}>
      {breadcrumbs}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className={cn("font-ceremony text-balance leading-[0.98] tracking-[-0.03em]", ceremony ? "text-[2.75rem] md:text-[4.5rem]" : "text-[2.25rem] md:text-[3.5rem]")}>{title}</h1>
          {description ? <p className="mt-2 text-lead text-text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
