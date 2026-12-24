import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Fieldset } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";

import { type Look, type LookOption, resolveLook } from "./look";

/**
 * Renders every look option a preset declares; nothing here is preset-specific. A choice with colours in
 * `swatches` is drawn as those colours; the others are plain words. Each choice is one press.
 */
export function LookPicker({
  options,
  look,
  onChange,
  swatches,
  className,
}: {
  options: readonly LookOption[];
  look: Look | undefined;
  onChange: (next: Look) => void;
  /** Colours by choice value, from `SWATCHES`. */
  swatches?: Record<string, readonly string[]>;
  className?: string;
}) {
  const current = resolveLook(options, look);
  return (
    <div className={cn("grid gap-6", className)}>
      {options.map((option) => (
        <Fieldset key={option.key} legend={option.label} description={option.hint}>
          <RadioGroup
            aria-label={option.label}
            value={current[option.key]!}
            onValueChange={(value) => onChange({ ...current, [option.key]: value as string })}
            className="flex flex-wrap gap-2"
          >
            {option.choices.map((choice) => {
              const colours = swatches?.[choice.value];
              return (
                <Radio.Root
                  key={choice.value}
                  value={choice.value}
                  aria-label={choice.label}
                  className={cn(
                    "group cursor-pointer select-none font-medium outline-none transition-[scale,background-color,border-color,color] duration-(--duration-fast) active:scale-95",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                    colours
                      ? "grid min-w-16 justify-items-center gap-1.5 rounded-md p-1 text-label text-text-muted data-checked:text-text"
                      : "inline-flex min-h-11 items-center rounded-md border border-border-strong bg-surface-raised px-4 text-text hover:bg-sunken data-checked:border-text data-checked:bg-text data-checked:text-background",
                  )}
                >
                  {colours ? (
                    <span
                      aria-hidden
                      className="size-11 rounded-full ring-1 ring-border-strong ring-offset-3 ring-offset-background transition-shadow duration-(--duration-fast) group-hover:ring-2 group-data-checked:ring-3 group-data-checked:ring-text"
                      style={{
                        background: `linear-gradient(135deg, ${colours.map((c, i) => `${c} ${(i * 100) / colours.length}% ${((i + 1) * 100) / colours.length}%`).join(", ")})`,
                      }}
                    />
                  ) : null}
                  <span>{choice.label}</span>
                </Radio.Root>
              );
            })}
          </RadioGroup>
        </Fieldset>
      ))}
    </div>
  );
}
