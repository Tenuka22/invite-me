import { useRender } from "@base-ui/react/use-render";
import { cn } from "@invite-me/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * The app's only navigation: one outlined pill, centred at the top of every size. Brand first, then
 * destinations, then one primary action. Nothing else navigates (no sidebar, no tab bar). Children are
 * `NavLink`s and at most one `NavAction`; put the brand in as the first child.
 */
export function NavBar({ label = "Main", className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("pointer-events-none fixed inset-x-0 top-3 z-(--z-nav) flex justify-center px-3 print:hidden", className)}>
      <nav
        aria-label={label}
        className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border-[1.5px] border-text bg-surface-raised p-1.5 shadow-overlay"
      >
        {children}
      </nav>
    </div>
  );
}

export type NavLinkProps = useRender.ComponentProps<"a"> & {
  icon?: LucideIcon;
  label: string;
  active?: boolean;
  /** `primary` is the one action pill (Create, Sign in). */
  tone?: "default" | "primary";
};

/** One destination. Active is a filled ink pill with `aria-current`. Below `sm` an inactive item shows only its icon. */
export function NavLink({ icon: Icon, label, active = false, tone = "default", className, render, ref, ...rest }: NavLinkProps) {
  return useRender({
    defaultTagName: "a",
    render,
    ref,
    props: {
      ...rest,
      "aria-current": active ? "page" : undefined,
      "aria-label": label,
      className: cn(
        "inline-flex h-10 min-w-10 shrink-0 select-none items-center justify-center gap-2 rounded-full px-3 font-label text-label font-medium uppercase tracking-wide no-underline",
        "transition-colors duration-(--duration-fast) ease-(--ease-out) active:scale-[0.98] sm:px-4",
        tone === "primary"
          ? "bg-primary text-primary-foreground hover:bg-primary-hover"
          : active
            ? "bg-text text-background"
            : "text-text hover:bg-sunken",
        className,
      ),
      children: (
        <>
          {Icon ? <Icon className="size-5 shrink-0" strokeWidth={active ? 2.25 : 1.75} aria-hidden /> : null}
          <span className={cn(Icon && !active && tone !== "primary" && "sr-only sm:not-sr-only")}>{label}</span>
        </>
      ),
    },
  });
}

/**
 * The phone's tab bar: a floating dark pill pinned to the bottom (below `md` only). Inactive items
 * are icons; the active one grows into a sun-yellow icon + label. Children are `BottomNavItem`s.
 */
export function BottomNav({ label = "Main", className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-(--z-nav) flex justify-center px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden print:hidden",
        className,
      )}
    >
      <nav
        aria-label={label}
        className="pointer-events-auto flex w-full max-w-sm items-center justify-between gap-1 rounded-full bg-[#1d0b46] p-2 shadow-overlay"
      >
        {children}
      </nav>
    </div>
  );
}

export type BottomNavItemProps = useRender.ComponentProps<"a"> & { icon: LucideIcon; label: string; active?: boolean };

/** One tab. Active shows icon + label on a soft pill; inactive shows the icon only. */
export function BottomNavItem({ icon: Icon, label, active = false, className, render, ref, ...rest }: BottomNavItemProps) {
  return useRender({
    defaultTagName: "a",
    render,
    ref,
    props: {
      ...rest,
      "aria-current": active ? "page" : undefined,
      "aria-label": label,
      className: cn(
        "inline-flex h-12 select-none items-center justify-center gap-2 rounded-full font-label text-label font-medium uppercase tracking-wide no-underline",
        "transition-[background-color,color,padding] duration-(--duration-base) ease-(--ease-out) active:scale-[0.97]",
        active ? "min-w-0 flex-[1.6] bg-[#fbf5ea]/15 px-3 min-[360px]:px-4 text-sun" : "w-12 shrink-0 text-[#fbf5ea]/75 hover:text-[#fbf5ea]",
        className,
      ),
      children: (
        <>
          <Icon className="size-6 shrink-0" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
          {active ? <span>{label}</span> : null}
        </>
      ),
    },
  });
}

/** The centre create action of the `BottomNav`: a round sun button. */
export function BottomNavAction({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-12 shrink-0 place-items-center rounded-full bg-sun text-[#1d0b46] transition-transform duration-(--duration-fast) active:scale-95"
    >
      <Icon className="size-6" strokeWidth={2.25} aria-hidden />
    </button>
  );
}

/** A `NavLink` that is a button (opens a dialog). */
export function NavAction(props: Omit<NavLinkProps, "tone" | "active" | "render"> & { onClick?: () => void; children?: ReactNode }) {
  return <NavLink {...props} tone="primary" render={<button type="button" />} />;
}
