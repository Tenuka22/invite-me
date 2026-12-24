import type { PresetId } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";

import { PRESETS } from "@/presets";
import { type Look, resolveLook } from "@/presets/look";
import { SWATCHES } from "@/presets/thumbs";

/** The option of a design that sets its colours, or nothing when it has one set. */
export function colourOption(id: PresetId) {
  return PRESETS[id].lookOptions.find((option) => SWATCHES[id][option.default]);
}

/** A design's colours as dots. Pressing one recolours the poster beside it. */
export function DesignSwatches({ id, look, onChange, className }: { id: PresetId; look: Look; onChange: (look: Look) => void; className?: string }) {
  const option = colourOption(id);
  if (!option) return null;
  const current = resolveLook([option], look)[option.key];
  return (
    // Over the link that covers the whole card.
    <div role="group" aria-label={`Colours of ${PRESETS[id].name}`} className={cn("relative z-1 -ml-2 flex flex-wrap", className)}>
      {option.choices.map((choice) => {
        const colours = SWATCHES[id][choice.value]!;
        return (
          <button
            key={choice.value}
            type="button"
            aria-label={choice.label}
            title={choice.label}
            aria-pressed={choice.value === current}
            onClick={() => onChange({ ...look, [option.key]: choice.value })}
            className="group/dot grid size-11 place-items-center rounded-full"
          >
            <span
              aria-hidden
              className="size-6 rounded-full ring-1 ring-border-strong ring-offset-2 ring-offset-background transition-[box-shadow,scale] duration-(--duration-fast) group-hover/dot:scale-110 group-aria-pressed/dot:ring-[3px] group-aria-pressed/dot:ring-text"
              style={{ background: `linear-gradient(135deg, ${colours.map((c, i) => `${c} ${(i * 100) / colours.length}% ${((i + 1) * 100) / colours.length}%`).join(", ")})` }}
            />
          </button>
        );
      })}
    </div>
  );
}
