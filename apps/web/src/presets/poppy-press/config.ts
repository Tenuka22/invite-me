import { type Look, type LookOption, resolveLook as resolveWith } from "../look";

export const PRESET_NAME = "Poppy Press";

/** Everything a host can change about this design; handled in `poppy.css` and `thumb.tsx`. */
export const LOOK_OPTIONS = [
  {
    key: "palette",
    label: "Ink",
    hint: "One ink letterpressed on tinted cotton paper.",
    default: "poppy",
    choices: [
      { value: "poppy", label: "Poppy on cream" },
      { value: "plum", label: "Plum on blush" },
      { value: "leaf", label: "Leaf on sage" },
      { value: "ink", label: "Indigo on grey-blue" },
    ],
  },
] as const satisfies readonly LookOption[];

export function resolveLook(raw: Look | undefined): Look {
  return resolveWith(LOOK_OPTIONS, raw);
}
