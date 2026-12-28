import { type Look, type LookOption, resolveLook as resolveWith } from "../look";

export const PRESET_NAME = "Sandakada";

/** The colours of a painted temple wall. */
export const LOOK_OPTIONS = [
  {
    key: "paint",
    label: "Colours",
    default: "ochre",
    choices: [
      { value: "ochre", label: "Ochre" },
      { value: "vermilion", label: "Vermilion" },
      { value: "jade", label: "Jade" },
    ],
  },
] as const satisfies readonly LookOption[];

export function resolveLook(raw: Look | undefined): Look {
  return resolveWith(LOOK_OPTIONS, raw);
}
