import type { PresetId } from "@invite-me/api/invites/card";
import type { ComponentType } from "react";

import { CeylonThumb } from "./ceylon-block-print/thumb";
import { BeiraThumb } from "./beira-dusk/thumb";
import { GoldenThumb } from "./traditional-golden-caller/thumb";
import { SanniThumb } from "./sanni-tiles/thumb";
import { PoppyThumb } from "./poppy-press/thumb";
import { PalaceThumb } from "./palace-doors/thumb";
import { RanThumb } from "./ran-poruwa/thumb";
import { NelumThumb } from "./nelum/thumb";
import { MayuraThumb } from "./mayura-raathri/thumb";
import { FieldThumb } from "./field/thumb";
import { KiteThumb } from "./kite/thumb";
import { BloomThumb } from "./bloom/thumb";
import { HandaThumb } from "./handa/thumb";
import { PRESETS } from "./index";
import { type Look, resolveLook } from "./look";
import type { ThumbArtProps } from "./thumb-text";

/** Static poster art for each preset, used by the invitation thumbnail. */
export const THUMBS: Record<PresetId, ComponentType<ThumbArtProps>> = {
  "traditional-golden-caller": GoldenThumb,
  "beira-dusk": BeiraThumb,
  "ceylon-block-print": CeylonThumb,
  "sanni-tiles": SanniThumb,
  "poppy-press": PoppyThumb,
  "palace-doors": PalaceThumb,
  "ran-poruwa": RanThumb,
  nelum: NelumThumb,
  "mayura-raathri": MayuraThumb,
  field: FieldThumb,
  kite: KiteThumb,
  bloom: BloomThumb,
  handa: HandaThumb,
};

/** The colours of each look choice, for the swatch dots. Choices without a colour (music) have none. */
export const SWATCHES: Record<PresetId, Record<string, readonly string[]>> = {
  "traditional-golden-caller": {
    ivory: ["#fbf6e9", "#7a2331"],
    rose: ["#fdf1ef", "#8a2a3a"],
    midnight: ["#141b33", "#e8c46a"],
    emerald: ["#0f2b23", "#e8c46a"],
    ruby: ["#a3132c"],
    sapphire: ["#1d4b9a"],
    pearl: ["#fdf8ec"],
  },
  "palace-doors": {
    ivory: ["#fbf6e9", "#7a2331"],
    rose: ["#fdf1ef", "#a14a58"],
    midnight: ["#141b33", "#d6b05a"],
    emerald: ["#0f2b23", "#d6b05a"],
  },
  "beira-dusk": {
    golden: ["#a0432a", "#f9bd5b"],
    dusk: ["#1d3a4e", "#e8794a"],
    moon: ["#142242", "#a3bfcd"],
  },
  "ceylon-block-print": {
    crimson: ["#e8e1d3", "#a50f2b"],
    coral: ["#d86a5e", "#1c2748", "#55764f"],
  },
  "sanni-tiles": {
    teal: ["#0c6b71", "#f6ac1c", "#d93f24"],
    clay: ["#a5412a", "#f5a91f", "#a3203f"],
  },
  "poppy-press": {
    poppy: ["#efe9de", "#d95a14"],
    plum: ["#f4e7e5", "#6b2350"],
    leaf: ["#e8ecdf", "#2e5b3a"],
    ink: ["#e5e8ee", "#2f3b78"],
  },
  "ran-poruwa": {},
  nelum: {},
  "mayura-raathri": {},
  field: {},
  kite: {},
  bloom: {},
  handa: {},
};

/** The field behind a design that has one set of colours, or whose first set would hide the card on its own colour. */
const FIELD: Partial<Record<PresetId, string>> = {
  "palace-doors": "#cf9f45",
  "ran-poruwa": "#d9a94e",
  nelum: "#d98b96",
  "mayura-raathri": "#1f6b5c",
  field: "#ffb347",
  kite: "#0b3f78",
  bloom: "#c8402a",
  handa: "#0d1c38",
};

/** A strong colour from the design's own palette, to stand its card on. It follows the look when the look has colours. */
export function fieldFor(id: PresetId, look: Look = {}): string {
  const option = PRESETS[id].lookOptions.find((o) => SWATCHES[id][o.default]);
  const picked = option ? resolveLook([option], look)[option.key]! : "";
  if (!option || (picked === option.default && FIELD[id])) return FIELD[id] ?? "var(--young)";
  return SWATCHES[id][picked]!.at(-1)!;
}
