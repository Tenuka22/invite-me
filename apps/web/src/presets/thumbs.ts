import type { PresetId } from "@invite-me/api/invites/card";
import type { ComponentType } from "react";

import { CeylonThumb } from "./ceylon-block-print/thumb";
import { BeiraThumb } from "./beira-dusk/thumb";
import { GoldenThumb } from "./traditional-golden-caller/thumb";
import { SanniThumb } from "./sanni-tiles/thumb";
import type { ThumbArtProps } from "./thumb-text";

/** Static poster art for each preset, used by the invitation thumbnail. */
export const THUMBS: Record<PresetId, ComponentType<ThumbArtProps>> = {
  "traditional-golden-caller": GoldenThumb,
  "beira-dusk": BeiraThumb,
  "ceylon-block-print": CeylonThumb,
  "sanni-tiles": SanniThumb,
};

/** The colours of each look choice, for the swatch dots. Choices without a colour (music) have none. */
export const SWATCHES: Record<PresetId, Record<string, readonly string[]>> = {
  "traditional-golden-caller": {
    ivory: ["#fbf6e9", "#7a2331"],
    rose: ["#fdf1ef", "#8a2a3a"],
    midnight: ["#141b33", "#e8c46a"],
    emerald: ["#0f2b23", "#e8c46a"],
  },
  "beira-dusk": {
    golden: ["#fbe6b0", "#eea06c"],
    dusk: ["#f7c98a", "#df7a5f"],
  },
  "ceylon-block-print": {
    crimson: ["#e8e1d3", "#a50f2b"],
    coral: ["#d86a5e", "#1c2748", "#55764f"],
  },
  "sanni-tiles": {
    teal: ["#dcd8c0", "#86a9ab"],
    clay: ["#ead9c3", "#cf8a70"],
  },
};
