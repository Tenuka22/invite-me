import { type Look, type LookOption, resolveLook as resolveWith } from "../look";

export type { Look };

export const PRESET_NAME = "Palace Doors";

/** What a host can change about the Palace Doors card. */
export const LOOK_OPTIONS = [
  {
    key: "backdrop",
    label: "Card colour",
    default: "ivory",
    choices: [
      { value: "ivory", label: "Ivory" },
      { value: "rose", label: "Rose" },
      { value: "midnight", label: "Midnight" },
      { value: "emerald", label: "Emerald" },
    ],
  },
  {
    key: "arch",
    label: "Doorway",
    default: "palace",
    choices: [
      { value: "palace", label: "Palace arch" },
      { value: "bo", label: "Bo leaf" },
    ],
  },
  {
    key: "opening",
    label: "Opening",
    default: "doors",
    choices: [
      { value: "doors", label: "Carved doors" },
      { value: "none", label: "Already open" },
    ],
  },
] as const satisfies readonly LookOption[];

/** Palace Doors look with defaults filled in. */
export function resolveLook(raw: Look | undefined): Look {
  return resolveWith(LOOK_OPTIONS, raw);
}
