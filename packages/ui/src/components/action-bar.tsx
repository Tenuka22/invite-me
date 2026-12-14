import { cn } from "@invite-me/ui/lib/utils";
import type { ReactNode } from "react";

/**
 * A page's primary action, docked within thumb reach on phones (for example "Add guest"). It is fixed
 * above the tab bar by default, or to the bottom edge with `aboveTabs={false}`. Children are full-width
 * buttons.
 *
 * It publishes no layout variable. The shell measures this bar and adds its height to `--bottom-bar-h`,
 * so scroll content can clear it.
 *
 * With `inlineFrom="md"` it stops being fixed from md up and renders its children inline, in the page
 * flow, so desktop keeps the action in the page header.
 */
export function ActionBar({
  aboveTabs = true,
  inlineFrom,
  className,
  children,
}: {
  /** Sit above the tab bar (`--tabbar-h`) rather than against the bottom edge. */
  aboveTabs?: boolean;
  /** From this breakpoint the bar is static and its actions sit inline. */
  inlineFrom?: "md";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 z-(--z-nav) border-t border-border bg-surface px-(--gutter) pt-3",
        aboveTabs ? "bottom-(--tabbar-h) pb-3" : "bottom-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        inlineFrom === "md" && "md:static md:border-t-0 md:bg-transparent md:px-0 md:pb-0 md:pt-0",
        className,
      )}
    >
      <div className={cn("flex w-full flex-col gap-2 [&>*]:w-full", inlineFrom === "md" && "md:flex-row md:justify-end md:[&>*]:w-auto")}>
        {children}
      </div>
    </div>
  );
}
