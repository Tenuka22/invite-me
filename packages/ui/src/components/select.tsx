import { Select as BeSelect, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@invite-me/ui/beui/select";
import { cn } from "@invite-me/ui/lib/utils";

export type SelectOption = { value: string; label: string; description?: string };

/** A single-choice list. */
export function Select({
  value,
  onValueChange,
  options,
  placeholder = "Choose one",
  "aria-label": ariaLabel,
  className,
}: {
  value: string | null;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  "aria-label"?: string;
  className?: string;
}) {
  return (
    <BeSelect value={value ?? ""} onValueChange={onValueChange} className={cn("min-w-0", className)}>
      <SelectTrigger aria-label={ariaLabel} className="h-12 border-border-strong bg-surface text-body hover:border-text-muted">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="min-w-44">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} label={o.label} className="min-h-11 cursor-pointer text-body">
            <span className="grid min-w-0">
              <span className="truncate">{o.label}</span>
              {o.description ? <span className="text-label text-text-muted">{o.description}</span> : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </BeSelect>
  );
}
