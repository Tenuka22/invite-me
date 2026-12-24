import type { Card } from "@invite-me/api/invites/card";
import type { CSSProperties } from "react";

import { nameUnits } from "./copy";

export type ThumbSize = "sm" | "md" | "lg";

/** Props every preset thumb receives. Sizing is done with container units, so one art serves all sizes. */
export type ThumbArtProps = { card: Card; size: ThumbSize };

/**
 * How a preset sets its names: average advance per character (em), name box width (cqw), line height,
 * the vertical zone the names must stay inside (fractions of card height, from the top) and padding
 * inside that zone (cqw).
 */
export type NameFace = {
  em: number;
  boxCqw: number;
  lineHeight: number;
  zone: [number, number];
  padCqw: number;
};

/** The words a thumb shows, and the style its names use. */
export type ThumbText = { name1: string; name2: string; date: string; nameStyle: CSSProperties };

/** Wrapper width per thumb size, in px. */
const WIDTH_PX: Record<ThumbSize, number> = { sm: 96, md: 160, lg: 240 };
/** Hard floor for name size per thumb size, in px. */
const FLOOR_PX: Record<ThumbSize, number> = { sm: 12, md: 14, lg: 14 };
/** Largest name size, in container-width units: the generous design size. */
const DESIGN_MAX_CQW = 17;
/** Card height in container-width units (aspect 9:16). */
const CARD_HEIGHT_CQW = (100 * 16) / 9;
/** Width of a space, in em. */
const SPACE_EM = 0.3;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Names never break inside a word; they wrap between words and clamp at five lines. */
export const NAME_BLOCK: CSSProperties = {
  overflowWrap: "normal",
  wordBreak: "keep-all",
  hyphens: "none",
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 5,
  overflow: "hidden",
};

function titleCase(text: string) {
  return text.trim().toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

/** The card's two names, title-cased. */
export function thumbNames(card: Card) {
  return { name1: titleCase(card.name1), name2: titleCase(card.name2) };
}

function firstWord(name: string) {
  return name.split(" ")[0]!;
}

/** Words of "name1 & name2", the way the art sets them. */
function wordsOf(name1: string, name2: string) {
  return [...name1.split(" "), "&", ...name2.split(" ")];
}

/** Lines the words take when set greedily at a font size (cqw), by advance-width estimate. */
function linesNeeded(words: string[], fontCqw: number, face: NameFace) {
  const space = SPACE_EM * face.em * fontCqw;
  let lines = 1;
  let used = 0;
  for (const w of words) {
    const width = nameUnits(w) * face.em * fontCqw;
    if (used === 0) used = width;
    else if (used + space + width <= face.boxCqw) used += space + width;
    else {
      lines++;
      used = width;
    }
  }
  return lines;
}

/**
 * The largest font (cqw) at which every word fits the name box and the lines fit the zone, searched in
 * tenths from the design maximum down to the floor. Undefined when no size fits.
 */
function largestFit(words: string[], floorCqw: number, face: NameFace): number | undefined {
  const zoneCqw = (face.zone[1] - face.zone[0]) * CARD_HEIGHT_CQW - face.padCqw;
  const longest = Math.max(...words.map(nameUnits));
  for (let tenths = Math.round(DESIGN_MAX_CQW * 10); tenths >= Math.ceil(floorCqw * 10); tenths--) {
    const f = tenths / 10;
    if (longest * face.em * f > face.boxCqw) continue;
    if (linesNeeded(words, f, face) * face.lineHeight * f <= zoneCqw) return f;
  }
  return undefined;
}

/**
 * Names, a short UTC date ("23 Jan 2027", "23 Jan" at sm) and the name style. Names are full at md and
 * lg when they fit, otherwise first words; sm always shows first words. The name size is the largest
 * that fits the box and zone, never below the hard floor. A word that cannot fit even at the floor
 * breaks inside itself (`overflow-wrap: anywhere`) rather than running out of the card.
 */
export function thumbText(card: Card, size: ThumbSize, face: NameFace): ThumbText {
  const full = thumbNames(card);
  const first = { name1: firstWord(full.name1), name2: firstWord(full.name2) };
  const floorCqw = (FLOOR_PX[size] / WIDTH_PX[size]) * 100;
  const candidates = size === "sm" ? [first] : [full, first];

  let shown = { ...first, size: floorCqw, anywhere: true };
  for (const c of candidates) {
    const fit = largestFit(wordsOf(c.name1, c.name2), floorCqw, face);
    if (fit !== undefined) {
      shown = { ...c, size: fit, anywhere: false };
      break;
    }
  }

  const date = new Date(card.date);
  return {
    name1: shown.name1,
    name2: shown.name2,
    date: `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}${size === "sm" ? "" : " " + date.getUTCFullYear()}`,
    nameStyle: {
      ...NAME_BLOCK,
      fontSize: `${shown.size.toFixed(1)}cqw`,
      ...(/[\u0D80-\u0DFF]/.test(shown.name1 + shown.name2) ? { lineHeight: 1.3, letterSpacing: 0 } : {}),
      ...(shown.anywhere ? { overflowWrap: "anywhere", hyphens: "auto" } : {}),
    },
  };
}
