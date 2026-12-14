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
