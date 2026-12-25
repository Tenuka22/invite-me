import { Checkbox as BeCheckbox } from "@invite-me/ui/beui/checkbox";
import { Switch as BeSwitch } from "@invite-me/ui/beui/switch";
import { cn } from "@invite-me/ui/lib/utils";

/** On/off setting with its label and a one-line description; the whole row is the target. */
export function Switch({ checked, onCheckedChange, label, description, className }: { checked: boolean; onCheckedChange: (checked: boolean) => void; label: string; description?: string; className?: string }) {
  return (
    <label className={cn("flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-lg border border-border bg-surface-raised px-4 py-2", className)}>
      <span className="grid min-w-0">
        <span className="font-medium">{label}</span>
        {description ? <span className="text-label text-text-muted">{description}</span> : null}
      </span>
      <BeSwitch checked={checked} onCheckedChange={onCheckedChange} ariaLabel={label} />
    </label>
  );
}

export function Checkbox({ checked, onCheckedChange, label, className }: { checked: boolean; onCheckedChange: (checked: boolean) => void; label: string; className?: string }) {
  return <BeCheckbox checked={checked} onCheckedChange={onCheckedChange} label={label} className={cn("flex min-h-11 [&_button]:size-6 [&_span]:text-body", className)} />;
}
