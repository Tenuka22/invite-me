import type { PresetId } from "@invite-me/api/invites/card";

import { BeiraGuestPage } from "./beira-dusk/art";
import { LOOK_OPTIONS as BEIRA_LOOK, PRESET_NAME as BEIRA_NAME } from "./beira-dusk/config";
import { CeylonGuestPage } from "./ceylon-block-print/art";
import { LOOK_OPTIONS as CEYLON_LOOK, PRESET_NAME as CEYLON_NAME } from "./ceylon-block-print/config";
import { LOOK_OPTIONS as SANNI_LOOK, PRESET_NAME as SANNI_NAME } from "./sanni-tiles/config";
import { SanniGuestPage } from "./sanni-tiles/art";
import { PoppyGuestPage } from "./poppy-press/art";
import { LOOK_OPTIONS as POPPY_LOOK, PRESET_NAME as POPPY_NAME } from "./poppy-press/config";
import { GoldenGuestPage } from "./traditional-golden-caller/art";
import { LOOK_OPTIONS as GOLDEN_LOOK, PRESET_NAME as GOLDEN_NAME } from "./traditional-golden-caller/config";
import { PalaceGuestPage } from "./palace-doors/art";
import { LOOK_OPTIONS as PALACE_LOOK, PRESET_NAME as PALACE_NAME } from "./palace-doors/config";
import { withLocale } from "./copy";
import "./sinhala.css";
import type { Preset } from "./types";

export const PRESETS: Record<PresetId, Preset> = {
  "traditional-golden-caller": {
    name: GOLDEN_NAME,
    blurb: "A Kandyan bride's jewellery: the sun and moon, and seven necklaces that swing.",
    lookOptions: GOLDEN_LOOK,
    GuestPage: withLocale(GoldenGuestPage),
  },
  "beira-dusk": {
    name: BEIRA_NAME,
    blurb: "Beira Lake in cut paper, with Seema Malaka lit at sunset. Tap the water to float a lamp.",
    lookOptions: BEIRA_LOOK,
    GuestPage: withLocale(BeiraGuestPage),
  },
  "ceylon-block-print": {
    name: CEYLON_NAME,
    blurb: "A pair of hansa stamped on handloom from a carved teak block, left aligned.",
    lookOptions: CEYLON_LOOK,
    GuestPage: withLocale(CeylonGuestPage),
  },
  "sanni-tiles": {
    name: SANNI_NAME,
    blurb: "Raised names on a glazed tile wall. Tap a tile to find the carved face behind it.",
    lookOptions: SANNI_LOOK,
    GuestPage: withLocale(SanniGuestPage),
  },
  "poppy-press": {
    name: POPPY_NAME,
    blurb: "Die-cut cotton paper and three engraved poppies, pressed in one ink.",
    lookOptions: POPPY_LOOK,
    GuestPage: withLocale(PoppyGuestPage),
  },
  "palace-doors": {
    name: PALACE_NAME,
    blurb: "Doors with your guest's name open on a lamplit palace hall.",
    lookOptions: PALACE_LOOK,
    GuestPage: withLocale(PalaceGuestPage),
  },
};

export function presetFor(id: string | undefined): Preset {
  return PRESETS[id as PresetId] ?? PRESETS["traditional-golden-caller"];
}
