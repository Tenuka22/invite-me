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
import { RanGuestPage } from "./ran-poruwa/art";
import { LOOK_OPTIONS as RAN_LOOK, PRESET_NAME as RAN_NAME } from "./ran-poruwa/config";
import { NelumGuestPage } from "./nelum/art";
import { LOOK_OPTIONS as NELUM_LOOK, PRESET_NAME as NELUM_NAME } from "./nelum/config";
import { MayuraGuestPage } from "./mayura-raathri/art";
import { LOOK_OPTIONS as MAYURA_LOOK, PRESET_NAME as MAYURA_NAME } from "./mayura-raathri/config";
import { FieldGuestPage } from "./field/art";
import { LOOK_OPTIONS as FIELD_LOOK, PRESET_NAME as FIELD_NAME } from "./field/config";
import { KiteGuestPage } from "./kite/art";
import { LOOK_OPTIONS as KITE_LOOK, PRESET_NAME as KITE_NAME } from "./kite/config";
import { BloomGuestPage } from "./bloom/art";
import { LOOK_OPTIONS as BLOOM_LOOK, PRESET_NAME as BLOOM_NAME } from "./bloom/config";
import { HandaGuestPage } from "./handa/art";
import { LOOK_OPTIONS as HANDA_LOOK, PRESET_NAME as HANDA_NAME } from "./handa/config";
import { namesIn, SINHALA, TAMIL } from "./sethun/card";
import { withLocale } from "./copy";
import { AVISHKA, SETHUN, TENUKA } from "./makers";
import "./sinhala.css";
import type { Preset } from "./types";

export const PRESETS: Record<PresetId, Preset> = {
  "traditional-golden-caller": {
    name: GOLDEN_NAME,
    maker: TENUKA,
    blurb: "A Kandyan bride's jewellery: the sun and moon, and seven necklaces that swing.",
    lookOptions: GOLDEN_LOOK,
    GuestPage: withLocale(GoldenGuestPage),
  },
  "beira-dusk": {
    name: BEIRA_NAME,
    maker: TENUKA,
    blurb: "Beira Lake in cut paper, with Seema Malaka lit at sunset. Tap the water to float a lamp.",
    lookOptions: BEIRA_LOOK,
    GuestPage: withLocale(BeiraGuestPage),
  },
  "ceylon-block-print": {
    name: CEYLON_NAME,
    maker: TENUKA,
    blurb: "A pair of hansa stamped on handloom from a carved teak block, left aligned.",
    lookOptions: CEYLON_LOOK,
    GuestPage: withLocale(CeylonGuestPage),
  },
  "sanni-tiles": {
    name: SANNI_NAME,
    maker: TENUKA,
    blurb: "Raised names on a glazed tile wall. Tap a tile to find the carved face behind it.",
    lookOptions: SANNI_LOOK,
    GuestPage: withLocale(SanniGuestPage),
  },
  "poppy-press": {
    name: POPPY_NAME,
    maker: TENUKA,
    blurb: "Die-cut cotton paper and three engraved poppies, pressed in one ink.",
    lookOptions: POPPY_LOOK,
    GuestPage: withLocale(PoppyGuestPage),
  },
  "palace-doors": {
    name: PALACE_NAME,
    maker: TENUKA,
    blurb: "Doors with your guest's name open on a lamplit palace hall.",
    lookOptions: PALACE_LOOK,
    GuestPage: withLocale(PalaceGuestPage),
  },
  "ran-poruwa": {
    name: RAN_NAME,
    maker: AVISHKA,
    blurb: "A pair of gold hansa bow to each other between lit oil lamps, under a makara arch.",
    lookOptions: RAN_LOOK,
    GuestPage: withLocale(RanGuestPage),
  },
  nelum: {
    name: NELUM_NAME,
    maker: AVISHKA,
    blurb: "A lotus opens on a lake at dawn, and two butterflies come to it.",
    lookOptions: NELUM_LOOK,
    GuestPage: withLocale(NelumGuestPage),
  },
  "mayura-raathri": {
    name: MAYURA_NAME,
    maker: AVISHKA,
    blurb: "A peacock opens his tail on a sapphire night, among araliya and fireflies.",
    lookOptions: MAYURA_LOOK,
    GuestPage: withLocale(MayuraGuestPage),
  },
  field: {
    name: FIELD_NAME,
    maker: SETHUN,
    blurb: "A couple runs through a field, and the ribbon in his hand flies through a tree to write the \u201c&\u201d.",
    lookOptions: FIELD_LOOK,
    supports: namesIn(),
    GuestPage: withLocale(FieldGuestPage),
  },
  kite: {
    name: KITE_NAME,
    maker: SETHUN,
    blurb: "The groom's kite string writes the \u201c&\u201d, and its loose end ties a bow on the reply button.",
    lookOptions: KITE_LOOK,
    supports: namesIn(),
    GuestPage: withLocale(KiteGuestPage),
  },
  bloom: {
    name: BLOOM_NAME,
    maker: SETHUN,
    blurb: "Poppies, and a letter both names share, handwritten once in each.",
    lookOptions: BLOOM_LOOK,
    supports: namesIn(SINHALA),
    GuestPage: withLocale(BloomGuestPage),
  },
  handa: {
    name: HANDA_NAME,
    maker: SETHUN,
    blurb: "The real moon of your wedding night, as seen from Colombo, rises over a lagoon behind your names.",
    lookOptions: HANDA_LOOK,
    supports: namesIn(SINHALA, TAMIL),
    GuestPage: withLocale(HandaGuestPage),
  },
};

export function presetFor(id: string | undefined): Preset {
  return PRESETS[id as PresetId] ?? PRESETS["traditional-golden-caller"];
}
