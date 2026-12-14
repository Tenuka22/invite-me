import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { cn } from "@invite-me/ui/lib/utils";
import { type ComponentProps, createContext, useContext } from "react";

export const Tabs = BaseTabs.Root;
export const TabsPanel = BaseTabs.Panel;

export type TabsVariant = "underline" | "segmented";
const VariantContext = createContext<TabsVariant>("underline");

/**
 * A row of tabs. `underline` (page tabs): a hairline with a sliding laterite underline under the
 * active tab. `segmented` (inside sheets and cards, the guest details sheet): a sunken track with
 * the active tab raised onto the surface.
 */
export function TabsList({ variant = "underline", className, children, ...props }: ComponentProps<typeof BaseTabs.List> & { variant?: TabsVariant }) {
  return (
    <VariantContext.Provider value={variant}>
      <BaseTabs.List
        {...props}
        className={cn(
          "relative flex",
          variant === "underline" ? "gap-1 overflow-x-auto border-b border-border" : "gap-1 rounded-md bg-sunken p-1",
          className as string,
        )}
      >
        {children}
        {variant === "underline" ? (
          <BaseTabs.Indicator className="absolute bottom-0 left-(--active-tab-left) h-0.5 w-(--active-tab-width) bg-primary transition-[left,width] duration-(--duration-base) ease-out" />
        ) : null}
      </BaseTabs.List>
    </VariantContext.Provider>
  );
}

/** A tab. The hit area is always 44px tall. */
export function Tab({ className, ...props }: ComponentProps<typeof BaseTabs.Tab>) {
  const variant = useContext(VariantContext);
  return (
    <BaseTabs.Tab
      {...props}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 px-3 text-body font-medium text-text-muted outline-none",
        "transition-colors duration-(--duration-fast) hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variant === "underline"
          ? "data-[active]:text-text"
          : "flex-1 rounded-md border border-transparent data-[active]:border-border data-[active]:bg-surface data-[active]:text-text",
        className as string,
      )}
    />
  );
}
