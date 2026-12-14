import { useRender } from "@base-ui/react/use-render";
import { cn } from "@invite-me/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { MouseEventHandler, ReactNode } from "react";

/**
 * The phone's primary navigation: up to five slots, fixed to the bottom edge. Phones only, so it hides
 * from md up, where the sidebar or rail takes over. Labels are always visible. Children are
 * `TabBarItem`s and at most one `TabBarAction`.
 */
export function BottomTabBar({ label = "Primary", className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "fixed inset-x-0 bottom-0 z-(--z-nav) flex h-(--tabbar-h) items-stretch border-t border-border bg-surface-raised pb-[env(safe-area-inset-bottom)] md:hidden",
        className,
      )}
    >
      {children}
    </nav>
  );
}

export type TabBarItemProps = useRender.ComponentProps<"button"> & {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  /** A count or dot-like value on the icon's top-right corner. */
  badge?: ReactNode;
};

/** One destination in the tab bar. Active shows `primary` ink, a heavier icon stroke and `aria-current`. */
export function TabBarItem({ icon: Icon, label, active = false, badge, className, render, ref, ...rest }: TabBarItemProps) {
  return useRender({
    defaultTagName: "button",
    render,
    ref,
    props: {
      ...rest,
      type: render ? undefined : "button",
      "aria-current": active ? "page" : undefined,
      className: cn(
        "relative flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 px-1 outline-none transition-colors duration-(--duration-fast) ease-(--ease-out)",
        active ? "text-primary" : "text-text-muted hover:text-text",
        className,
      ),
      children: (
        <>
          <span className="relative grid place-items-center">
            <Icon
              className="size-6"
              strokeWidth={active ? 2.25 : 1.75}
              fill="none"
              aria-hidden
            />
            {badge ? (
              <span className="absolute -right-2 -top-1.5 flex min-h-5 min-w-5 items-center justify-center rounded-sm bg-primary px-1 text-caption font-medium text-primary-foreground">
                {badge}
              </span>
            ) : null}
          </span>
          <span className="text-caption font-medium">{label}</span>
        </>
      ),
    },
  });
}

/**
 * The centred primary action (Create invitation). A 48px laterite disc that rises above the bar's top
 * edge, with its label under it. Pressing scales the disc only, to 0.96.
 */
export function TabBarAction({
  icon: Icon,
  label,
  onClick,
  className,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("group flex min-h-11 min-w-11 flex-1 flex-col items-center justify-end gap-1 pb-2 outline-none", className)}
    >
      <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground transition-[background-color,transform] duration-(--duration-fast) ease-(--ease-out) group-hover:bg-primary-hover group-active:scale-[0.96]">
        <Icon className="size-6" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="text-caption font-medium text-text">{label}</span>
    </button>
  );
}
