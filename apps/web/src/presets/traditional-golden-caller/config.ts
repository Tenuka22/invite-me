import { type Look, type LookOption, resolveLook as resolveWith } from "../look";

export const PRESET_NAME = "Traditional Golden Caller";

/** The colour behind the couple. His velvet and their stones are chosen to stand out from it. */
export const LOOK_OPTIONS = [
  {
    key: "backdrop",
    label: "Colours",
    default: "emerald",
    choices: [
      { value: "emerald", label: "Hill green" },
      { value: "rose", label: "Betel red" },
      { value: "midnight", label: "Night blue" },
    ],
  },
] as const satisfies readonly LookOption[];

/** The class in couple.css for a look, with the default filled in. */
export function coloursOf(raw: Look | undefined): string {
  const { backdrop } = resolveWith(LOOK_OPTIONS, raw);
  return backdrop === "rose" ? "gd-betel" : backdrop === "midnight" ? "gd-night" : "gd-green";
}
