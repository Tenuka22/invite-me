import { useRender } from "@base-ui/react/use-render";
import { cn } from "@invite-me/ui/lib/utils";
import { useIsApplePlatform } from "@invite-me/ui/lib/hooks/use-apple-platform";
import { ChevronRight, Search } from "lucide-react";
import { Fragment, type ReactElement, type ReactNode } from "react";

import { Kbd } from "./kbd";

/**
 * The desktop context bar, and the phone header. `start` holds the brand or a menu button, `children`
 * the breadcrumbs or page context, `end` the search trigger and account menu.
 */
export function TopBar({ start, children, end, className }: { start?: ReactNode; children?: ReactNode; end?: ReactNode; className?: string }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-(--z-header) flex h-(--header-h) shrink-0 items-center gap-3 border-b border-border bg-surface px-(--gutter)",
        className,
      )}
    >
      {start ? <div className="flex shrink-0 items-center">{start}</div> : null}
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      {end ? <div className="flex shrink-0 items-center gap-2">{end}</div> : null}
    </header>
  );
}

export type BreadcrumbItem = {
  label: string;
  /** Makes the crumb a link: pass the app's router link, for example `<Link to="/" />`. */
  render?: ReactElement;
};

/**
 * The trail to the current page. The last item is the page (`aria-current`) and never truncates below
 * 12 characters; longer labels ellipsise and keep their full text in `title`.
 */
export function Breadcrumbs({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)}>
      <ol className="flex min-w-0 items-center gap-1.5 text-label">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <Fragment key={`${index}-${item.label}`}>
              {index > 0 ? (
                <li aria-hidden="true" className="flex shrink-0 text-text-placeholder">
                  <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden />
                </li>
              ) : null}
              <li className="flex min-w-0 items-center">
                <BreadcrumbSegment {...item} current={current} />
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

function BreadcrumbSegment({ label, render, current }: BreadcrumbItem & { current: boolean }) {
  return useRender({
    defaultTagName: "span",
    render: current ? undefined : render,
    props: {
      title: label,
      "aria-current": current ? "page" : undefined,
      className: cn(
        "min-w-0 truncate",
        current ? "min-w-[12ch] max-w-[28rem] font-semibold text-text" : "max-w-48 text-text-muted hover:text-text hover:underline",
      ),
      children: label,
    },
  });
}

/**
 * A search field that is only a button: it opens the command palette. The shortcut hint follows the
 * platform, which is known only after mount, so it reads Ctrl K until then.
 */
export function SearchTrigger({ onClick, label = "Search or jump to…", className }: { onClick?: () => void; label?: string; className?: string }) {
  const apple = useIsApplePlatform();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-keyshortcuts={apple ? "Meta+K" : "Control+K"}
      className={cn(
        "flex h-11 w-full min-w-0 max-w-md items-center gap-2 rounded-md border border-border-strong bg-surface-raised px-3 text-left text-label text-text-placeholder outline-none transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-sunken active:bg-border",
        className,
      )}
    >
      <Search className="size-5 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 flex-1">{label}</span>
      <Kbd className="hidden md:inline-flex">{apple ? "⌘K" : "Ctrl K"}</Kbd>
    </button>
  );
}
