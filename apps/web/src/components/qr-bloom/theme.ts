import type { Card, PresetId } from "@invite-me/api/invites/card";

import { SWATCHES, fieldFor, swatchOption } from "@/presets/thumbs";
import { resolveLook } from "@/presets/look";

type Rgb = [number, number, number];
export type Blossom = "rose" | "lily" | "peony";
export type QrTheme = {
  /** Behind the code's sheet. */
  field: string;
  /** Words on that. */
  onField: string;
  /** The code's squares: always dark enough for a camera. */
  ink: string;
  /** The middles of its three eyes. */
  eye: string;
  petal: string;
  /** The lighter flowers in the bouquet. */
  pale: string;
  palest: string;
  paper: string;
  blossom: Blossom;
};

const BLOSSOMS: Record<PresetId, Blossom> = {
  "traditional-golden-caller": "rose",
  dumbara: "rose",
  sandakada: "lily",
  "palace-doors": "rose",
  "mal-uyana": "rose",
  "beira-dusk": "peony",
  "ceylon-block-print": "peony",
  "sanni-tiles": "peony",
  "poppy-press": "rose",
  "ran-poruwa": "rose",
  nelum: "lily",
  "mayura-raathri": "lily",
  field: "peony",
  kite: "peony",
  bloom: "lily",
  handa: "lily",
  jambu: "rose",
  cheers: "peony",
  bow: "peony",
  "little-racer": "rose",
  "ribbon-cake": "peony",
  "podi-aliya": "peony",
  papare: "peony",
};

const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hexOf = (rgb: readonly number[]) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
export const mix = (a: string, b: string, share: number) => {
  const to = rgbOf(b);
  return hexOf(rgbOf(a).map((c, i) => c + (to[i]! - c) * share));
};
const light = (hex: string) => {
  const [r, g, b] = rgbOf(hex).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const onWhite = (hex: string) => 1.05 / (light(hex) + 0.05);
const chroma = (hex: string) => Math.max(...rgbOf(hex)) - Math.min(...rgbOf(hex));
/** The colour, darkened until it stands out from white this much. */
const darkened = (hex: string, contrast: number) => {
  let dark = hex;
  while (onWhite(dark) < contrast) dark = mix(dark, "#000000", 0.12);
  return dark;
};

/** The design's own colours, made fit for a code that has to scan. */
export function qrTheme(card: Card): QrTheme {
  const option = swatchOption(card.preset);
  const swatches = option ? (SWATCHES[card.preset][resolveLook([option], card.look)[option.key]!] ?? []) : [];
  const named = fieldFor(card.preset, card.look);
  const field = named.startsWith("#") ? named : "#2e7d3a";
  const all = [field, ...swatches];
  const darkest = all.reduce((a, b) => (light(b) < light(a) ? b : a));
  const petal = all.reduce((a, b) => (chroma(b) > chroma(a) ? b : a));
  // The design's own light colour, when it has one that still shows on paper.
  const palest = all.filter((c) => onWhite(c) > 1.25 && onWhite(c) < 2.4).sort((a, b) => chroma(b) - chroma(a))[0] ?? petal;
  return {
    field,
    onField: light(field) > 0.36 ? "#17211c" : "#fffdf6",
    ink: darkened(darkest, 9),
    eye: darkened(petal, 5),
    petal,
    pale: mix(petal, "#ffffff", 0.38),
    palest: palest === petal ? mix(petal, "#ffffff", 0.7) : palest,
    paper: mix("#ffffff", petal, 0.04),
    blossom: BLOSSOMS[card.preset],
  };
}
