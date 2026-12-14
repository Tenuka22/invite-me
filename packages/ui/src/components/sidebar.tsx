import { useRender } from "@base-ui/react/use-render";
import { cn } from "@invite-me/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import { createContext, type MouseEvent, type ReactNode, useContext, useId } from "react";

import { Tooltip } from "./popover";

type SidebarContextValue = { collapsed: boolean; compact: boolean };

const SidebarContext = createContext<SidebarContextValue>({ collapsed: false, compact: false });

function useSidebarContext() {
  return useContext(SidebarContext);
}

/**
 * The app's primary navigation. Expanded it is `--sidebar-w` with labelled groups; `collapsed` turns
 * it into an icon rail of `--rail-w` whose items show their label in a tooltip on hover and focus.
 * Presentational: the app owns routing and passes `render` to items. The whole rail scrolls as one
 * column; the shell sets its own top offset with `className` when it sits under the top bar.
 */
export function Sidebar({
  collapsed = false,
  density = "default",
  label = "Main",
  className,
  children,
}: {
  collapsed?: boolean;
  /** `compact` (36px items) is for pointer-only desktop layouts at lg and up. */
  density?: "default" | "compact";
  /** Accessible name of the navigation landmark. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <SidebarContext value={{ collapsed, compact: density === "compact" }}>
      <nav
        aria-label={label}
        className={cn(
          "sticky top-0 flex h-dvh shrink-0 flex-col gap-1 overflow-x-hidden overflow-y-auto overscroll-contain border-r border-border bg-sunken py-4 transition-[width] duration-(--duration-base) ease-(--ease-in-out)",
          collapsed ? "w-(--rail-w) px-2" : "w-(--sidebar-w) px-3",
          className,
        )}
      >
        {children}
      </nav>
    </SidebarContext>
  );
}

/** Brand or workspace row at the top of the sidebar. */
export function SidebarHeader({ className, children }: { className?: string; children: ReactNode }) {
  const { collapsed } = useSidebarContext();
  return <div className={cn("flex min-h-11 shrink-0 items-center gap-3 pb-3", collapsed && "justify-center", className)}>{children}</div>;
}

/** A labelled run of items. The label is sentence case; on the rail it is kept for screen readers only. */
export function SidebarGroup({ label, className, children }: { label?: string; className?: string; children: ReactNode }) {
  const { collapsed } = useSidebarContext();
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={label ? labelId : undefined}
      className={cn("flex flex-col gap-0.5", collapsed ? "mt-3 border-t border-border pt-3" : "mt-4", className)}
    >
      {label ? (
        <div id={labelId} className={cn("px-3 pb-1 text-label font-medium text-text-muted", collapsed && "sr-only")}>
          {label}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export type SidebarItemProps = Omit<useRender.ComponentProps<"button">, "disabled"> & {
  icon: LucideIcon;
  label: string;
  /** Second line under the label. Use it for "Coming soon" on reserved, unbuilt items. */
  description?: string;
  badge?: ReactNode;
  active?: boolean;
  /**
   * Stays focusable and announced as unavailable (`aria-disabled`), does not activate. Keeps its
   * description reachable by keyboard, which a native `disabled` button would not.
   */
  disabled?: boolean;
};

/**
 * One destination. Renders a button by default; pass `render={<Link to="…" />}` to route. Active
 * shows the current place with a `primary-soft` fill and `aria-current="page"`. On the rail the
 * item is icon-only with an accessible name and a tooltip carrying its label.
 */
export function SidebarItem({ icon: Icon, label, description, badge, active = false, disabled = false, className, render, onClick, ref, ...rest }: SidebarItemProps) {
  const { collapsed, compact } = useSidebarContext();

  const item = useRender({
    defaultTagName: "button",
    render,
    ref,
    props: {
      ...rest,
      type: render ? undefined : "button",
      "aria-current": active ? "page" : undefined,
      "aria-disabled": disabled || undefined,
      "aria-label": collapsed ? (description ? `${label}, ${description}` : label) : undefined,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        if (disabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      },
      className: cn(
        "relative flex items-center rounded-md text-left text-label font-medium outline-none transition-colors duration-(--duration-fast) ease-(--ease-out)",
        collapsed
          ? cn("mx-auto justify-center", compact ? "size-9" : "size-11")
          : cn("w-full gap-3 px-3", compact ? "min-h-9" : "min-h-11"),
        disabled
          ? "cursor-not-allowed text-text opacity-50"
          : active
            ? "bg-primary-soft font-semibold text-primary"
            : "text-text hover:bg-surface active:bg-border",
        className,
      ),
      children: (
        <>
          <Icon className={cn("shrink-0", compact ? "size-4" : "size-5")} strokeWidth={1.75} aria-hidden />
          {collapsed ? (
            badge ? (
              <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-sm bg-primary px-1 text-caption font-medium text-primary-foreground">
                {badge}
              </span>
            ) : null
          ) : (
            <>
              <span className="flex min-w-0 flex-1 flex-col">
                <span>{label}</span>
                {description ? <span className="text-caption text-text-muted">{description}</span> : null}
              </span>
              {badge ? <span className="shrink-0 rounded-sm bg-surface px-1.5 text-caption font-medium text-text">{badge}</span> : null}
            </>
          )}
        </>
      ),
    },
  });

  if (!collapsed) return item;

  return (
    <Tooltip
      content={
        <span className="flex flex-col">
          {label}
          {description ? <span className="text-caption opacity-80">{description}</span> : null}
        </span>
      }
    >
      {item}
    </Tooltip>
  );
}

/** Pinned to the bottom of the sidebar: settings, account, or a plan notice. */
export function SidebarFooter({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mt-auto flex flex-col gap-1 border-t border-border pt-3", className)}>{children}</div>;
}
