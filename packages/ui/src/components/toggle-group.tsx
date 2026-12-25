import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import { cn } from "@invite-me/ui/lib/utils";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

export type SegmentOption = { value: string; label: string; icon?: ReactNode; count?: number };

/** A segmented control: exactly one option is always on (paper size, single/couple/group). */
export function SegmentedControl({
  value,
  onValueChange,
  options,
  "aria-label": ariaLabel,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SegmentOption[];
  "aria-label": string;
  className?: string;
}) {
  return (
    <BaseToggleGroup
      value={[value]}
      onValueChange={(next) => {
        // Pressing the active segment would switch it off; a segmented control keeps one on.
        const picked = next[0];
        if (picked) onValueChange(picked);
      }}
      aria-label={ariaLabel}
      className={cn("inline-flex w-full well gap-1 rounded-md bg-sunken p-1", className)}
    >
      {options.map((o) => (
        <Toggle
          key={o.value}
          value={o.value}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-sm px-3 font-medium text-text-muted transition-[color,background-color,box-shadow] duration-(--duration-fast) outline-none hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring data-pressed:bg-surface data-pressed:font-semibold data-pressed:text-text data-pressed:shadow-rest"
        >
          {o.icon}
          {o.label}
        </Toggle>
      ))}
    </BaseToggleGroup>
  );
}

/**
 * Filter chips: any number may be on, or none. Chips wrap onto new lines and never scroll or truncate.
 * `density="compact"` makes 36px chips for dense desktop toolbars.
 */
export function FilterChips({
  value,
  onValueChange,
  options,
  "aria-label": ariaLabel,
  density = "default",
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SegmentOption[];
  "aria-label": string;
  density?: "default" | "compact";
  className?: string;
}) {
  return (
    <BaseToggleGroup
      value={[value]}
      onValueChange={(next) => onValueChange(next[0] ?? options[0]!.value)}
      aria-label={ariaLabel}
      className={cn("flex flex-wrap gap-2", className)}
    >
      {options.map((o) => (
        <Toggle
          key={o.value}
          value={o.value}
          className={cn(
            "group inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface px-4 font-medium text-text outline-none transition-colors duration-(--duration-fast)",
            "hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
            "data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground",
            "disabled:cursor-not-allowed disabled:opacity-50",
            density === "compact" ? "h-9 text-label" : "min-h-11 text-label",
          )}
        >
          <Check className="hidden size-4 group-data-pressed:inline" strokeWidth={1.75} aria-hidden />
          {o.icon}
          {o.label}
          {o.count !== undefined ? <span className="text-text-muted tabular-nums group-data-pressed:text-primary-foreground">{o.count}</span> : null}
        </Toggle>
      ))}
    </BaseToggleGroup>
  );
}
