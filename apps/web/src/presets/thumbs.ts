import type { PresetId } from "@invite-me/api/invites/card";
import type { ComponentType } from "react";

import { CeylonThumb } from "./ceylon-block-print/thumb";
import { BeiraThumb } from "./beira-dusk/thumb";
import { DumbaraThumb } from "./dumbara/thumb";
import { SandakadaThumb } from "./sandakada/thumb";
import { GoldenThumb } from "./traditional-golden-caller/thumb";
import { SanniThumb } from "./sanni-tiles/thumb";
import { PoppyThumb } from "./poppy-press/thumb";
import { PalaceThumb } from "./palace-doors/thumb";
import { RanThumb } from "./ran-poruwa/thumb";
import { MalThumb } from "./mal-uyana/thumb";
import { NelumThumb } from "./nelum/thumb";
import { MayuraThumb } from "./mayura-raathri/thumb";
import { FieldThumb } from "./field/thumb";
import { KiteThumb } from "./kite/thumb";
import { BloomThumb } from "./bloom/thumb";
import { HandaThumb } from "./handa/thumb";
import { JambuThumb } from "./jambu/thumb";
import { CheersThumb } from "./cheers/thumb";
import { RibbonThumb } from "./ribbon-cake/thumb";
import { PapareThumb } from "./papare/thumb";
import { AliyaThumb } from "./podi-aliya/thumb";
import { BowThumb } from "./bow/thumb";
import { LittleRacerThumb } from "./little-racer/thumb";
import { OG_VERSION } from "@/lib/og-version";
import { PRESETS } from "./index";
import { type Look, resolveLook } from "./look";
import { FIELD, SWATCHES } from "./swatches";
import type { ThumbArtProps } from "./thumb-text";

/** Static poster art for each preset, used by the invitation thumbnail. */
export const THUMBS: Record<PresetId, ComponentType<ThumbArtProps>> = {
  "traditional-golden-caller": GoldenThumb,
  dumbara: DumbaraThumb,
  sandakada: SandakadaThumb,
  "mal-uyana": MalThumb,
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
  jambu: JambuThumb,
  cheers: CheersThumb,
  bow: BowThumb,
  "little-racer": LittleRacerThumb,
  "ribbon-cake": RibbonThumb,
  "podi-aliya": AliyaThumb,
  papare: PapareThumb,
};

export { SWATCHES };

/** The look option a design's swatches choose between, if it has colours to choose. */
export function swatchOption(id: PresetId) {
  return PRESETS[id].lookOptions.find((o) => SWATCHES[id][o.default]);
}

/** The ready-made picture of a design's sample card in a look, drawn by `scripts/seo-assets.ts`. */
export function posterFor(id: PresetId, look: Look = {}) {
  const option = swatchOption(id);
  const variant = option ? `-${resolveLook([option], look)[option.key]}` : "";
  return `/thumbs/${id}${variant}.webp?v=${OG_VERSION}`;
}

/** A strong colour from the design's own palette, to stand its card on. It follows the look when the look has colours. */
export function fieldFor(id: PresetId, look: Look = {}): string {
  const option = PRESETS[id].lookOptions.find((o) => SWATCHES[id][o.default]);
  const picked = option ? resolveLook([option], look)[option.key]! : "";
  if (!option || (picked === option.default && FIELD[id])) return FIELD[id] ?? "var(--young)";
  return SWATCHES[id][picked]!.at(-1)!;
}
