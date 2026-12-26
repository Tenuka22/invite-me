import { type Look, type LookOption, resolveLook as resolveWith } from "../look";

export const PRESET_NAME = "Cheers";

/** One ink on coloured paper; the pairs are in `cheers.css`. */
export const LOOK_OPTIONS = [
  {
    key: "palette",
    label: "Paper",
    hint: "One ink on coloured paper.",
    default: "blush",
    choices: [
      { value: "blush", label: "Wine on blush" },
      { value: "butter", label: "Brick on butter" },
      { value: "mint", label: "Forest on mint" },
      { value: "sky", label: "Navy on sky" },
    ],
  },
] as const satisfies readonly LookOption[];

export function resolveLook(raw: Look | undefined): Look {
  return resolveWith(LOOK_OPTIONS, raw);
}
