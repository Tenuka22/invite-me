import { type Look, type LookOption, resolveLook as resolveWith } from "../look";

export const PRESET_NAME = "Dumbara";

/** The dyes the cloth is woven in. */
export const LOOK_OPTIONS = [
  {
    key: "dye",
    label: "Colours",
    default: "madder",
    choices: [
      { value: "madder", label: "Black and madder" },
      { value: "indigo", label: "Indigo and saffron" },
      { value: "leaf", label: "Green and rust" },
    ],
  },
] as const satisfies readonly LookOption[];

export function resolveLook(raw: Look | undefined): Look {
  return resolveWith(LOOK_OPTIONS, raw);
}
