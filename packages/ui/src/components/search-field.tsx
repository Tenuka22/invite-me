import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "@invite-me/ui/lib/utils";
import { Search, X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { CONTROL } from "./field";

/**
 * A search box with a visible label by default. Escape or the clear button empties it.
 * `countText` turns the match count into a polite announcement, e.g. `(n) => \`${n} guests match\``.
 */
export function SearchField({
  label,
  value,
  onValueChange,
  placeholder,
  hideLabel,
  count,
  countText,
  className,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  /** Visually hides the label. The label stays in the accessibility tree. */
  hideLabel?: boolean;
  /** Number of matching items, announced politely after each change. */
  count?: number;
  countText?: (count: number) => string;
  className?: string;
}) {
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && value) {
      event.preventDefault();
      event.stopPropagation();
      onValueChange("");
    }
  }

  return (
    <BaseField.Root className={cn("grid gap-1.5", className)}>
      <BaseField.Label className={cn("text-label font-medium text-text", hideLabel && "sr-only")}>{label}</BaseField.Label>
      <div className={cn(CONTROL, "flex items-center gap-2 px-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring")}>
        <Search className="size-5 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden />
        <BaseField.Control
          type="search"
          value={value}
          placeholder={placeholder}
          onChange={(event) => onValueChange(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          className="min-h-0 min-w-0 flex-1 border-0 bg-transparent p-0 text-body text-text outline-none placeholder:text-text-placeholder [&::-webkit-search-cancel-button]:hidden"
        />
        {value ? (
          <button
            type="button"
            onClick={() => onValueChange("")}
            aria-label="Clear search"
            className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-(--duration-fast) hover:bg-sunken hover:text-text"
          >
            <X className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        ) : null}
      </div>
      <p role="status" aria-live="polite" className="min-h-0 text-label text-text-muted tabular-nums empty:hidden">
        {count !== undefined && value && countText ? countText(count) : null}
      </p>
    </BaseField.Root>
  );
}
