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
    <header className={cn("mb-6 grid gap-2", className)}>
      {breadcrumbs}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className={cn(ceremony ? "font-ceremony text-display leading-tight tracking-tight" : "font-ceremony text-heading leading-tight tracking-tight")}>{title}</h1>
          {description ? <p className="mt-1 text-text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
