import type { Card } from "@invite-me/api/invites/card";

import type { GuestPartyView } from "@/presets/types";

/** Trim sizes in millimetres, portrait. Landscape swaps them. */
export const SIZES = {
  a6: { label: "A6 card", w: 105, h: 148 },
  a5: { label: "A5 invitation", w: 148, h: 210 },
  a4: { label: "A4 poster", w: 210, h: 297 },
} as const;
export type SizeId = keyof typeof SIZES;

export type PerPage = 1 | 2 | 4;

/** Extra paper past the trim, so the cut can miss without a white edge. */
export const BLEED = 3;
/** Room between the page edge and the bleed, for the crop marks. */
const MARK_ZONE = 8;
export const PX_PER_MM = 96 / 25.4;

const A4 = { w: 210, h: 297 } as const;

/** Whether the closed cover each guest sees is printed: not at all, before each card, or on its own. */
export type Covers = "none" | "too" | "only";

export type PrintSpec = { size: SizeId; landscape: boolean; marks: boolean; perPage: PerPage; covers: Covers };
export type PrintPayload = PrintSpec & { card: Card; parties: (GuestPartyView | null)[] };

export type Slot = { x: number; y: number };
export type Cut = { x1: number; y1: number; x2: number; y2: number };

export type PrintLayout = {
  pageW: number;
  pageH: number;
  artW: number;
  artH: number;
  /** Distance from the page edge to the artwork, for crop marks on a single card. */
  inset: number;
  bleed: number;
  /** Where each card on a page sits, in the order the cards are listed. */
  slots: Slot[];
  /** Dashed cut lines between cards on a multi-up sheet. */
  cuts: Cut[];
};

export function trimOf(size: SizeId, landscape: boolean): { w: number; h: number } {
  const { w, h } = SIZES[size];
  return landscape ? { w: h, h: w } : { w, h };
}

/**
 * Ways to lay cards on an A4 sheet, tried in order. The first that fits wins, so a 2-up A6 runs landscape
 * and a 2-up A5 runs portrait.
 */
const GRIDS: Record<Exclude<PerPage, 1>, { cols: number; rows: number; landscape: boolean }[]> = {
  2: [
    { cols: 2, rows: 1, landscape: true },
    { cols: 1, rows: 2, landscape: false },
  ],
  4: [
    { cols: 2, rows: 2, landscape: false },
    { cols: 2, rows: 2, landscape: true },
  ],
};

function fitSheet(trimW: number, trimH: number, perPage: Exclude<PerPage, 1>) {
  for (const grid of GRIDS[perPage]) {
    const paper = grid.landscape ? { w: A4.h, h: A4.w } : { w: A4.w, h: A4.h };
    if (grid.cols * trimW <= paper.w && grid.rows * trimH <= paper.h) return { ...grid, paper };
  }
  return null;
}

/** The cards-per-page choices that fit the chosen size and direction. One card a page always fits. */
export function perPageOptions(size: SizeId, landscape: boolean): PerPage[] {
  const { w, h } = trimOf(size, landscape);
  const options: PerPage[] = [1];
  if (fitSheet(w, h, 2)) options.push(2);
  if (fitSheet(w, h, 4)) options.push(4);
  return options;
}

export function layoutFor({ size, landscape, marks, perPage }: Omit<PrintSpec, "covers">): PrintLayout {
  const trim = trimOf(size, landscape);
  if (perPage === 1) {
    // Crop marks only exist on a single card, which is printed at trim size on its own sheet.
    const bleed = marks ? BLEED : 0;
    const inset = marks ? MARK_ZONE - BLEED : 0;
    const artW = trim.w + 2 * bleed;
    const artH = trim.h + 2 * bleed;
    return { pageW: artW + 2 * inset, pageH: artH + 2 * inset, artW, artH, inset, bleed, slots: [{ x: inset, y: inset }], cuts: [] };
  }
  const sheet = fitSheet(trim.w, trim.h, perPage);
  if (!sheet) throw new Error(`${perPage} cards of this size do not fit a page`);
  const { paper, cols, rows } = sheet;
  const ox = (paper.w - cols * trim.w) / 2;
  const oy = (paper.h - rows * trim.h) / 2;
  const slots: Slot[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push({ x: ox + c * trim.w, y: oy + r * trim.h });
  const cuts: Cut[] = [];
  for (let c = 1; c < cols; c++) cuts.push({ x1: ox + c * trim.w, y1: 0, x2: ox + c * trim.w, y2: paper.h });
  for (let r = 1; r < rows; r++) cuts.push({ x1: 0, y1: oy + r * trim.h, x2: paper.w, y2: oy + r * trim.h });
  return { pageW: paper.w, pageH: paper.h, artW: trim.w, artH: trim.h, inset: 0, bleed: 0, slots, cuts };
}

/** Which cards (by index in the list) go on each page, in order. */
export function paginate(count: number, perPage: PerPage): number[][] {
  const pages: number[][] = [];
  for (let start = 0; start < count; start += perPage) {
    pages.push(Array.from({ length: Math.min(perPage, count - start) }, (_, k) => start + k));
  }
  return pages;
}

export type Side = "cover" | "card";

/** One printed page. `mirrored` swaps left and right, so a cover lands on the back of its own card. */
export type PrintPage = { side: Side; mirrored: boolean; cards: number[] };

/**
 * Every page of a job, in order. With covers, each page of covers comes just before the page of its cards, so
 * the two are the front and back of one sheet when printed on both sides.
 */
export function pagesFor(count: number, perPage: PerPage, covers: Covers): PrintPage[] {
  return paginate(count, perPage).flatMap((cards): PrintPage[] => {
    const card: PrintPage = { side: "card", mirrored: false, cards };
    if (covers === "none") return [card];
    const cover: PrintPage = { side: "cover", mirrored: covers === "too", cards };
    return covers === "only" ? [cover] : [cover, card];
  });
}

/** The cards of one page, each with the spot it takes on the sheet. */
export function placements(layout: PrintLayout, page: PrintPage): { index: number; x: number; y: number }[] {
  return page.cards.map((index, k) => {
    const { x, y } = layout.slots[k];
    return { index, x: page.mirrored ? layout.pageW - x - layout.artW : x, y };
  });
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** A job in words: "4 cards + 4 covers" and "8 A5 pages". Several to a sheet always print on A4. */
export function summaryOf(cards: number, { size, perPage, covers }: Pick<PrintSpec, "size" | "perPage" | "covers">): { what: string; pages: string } {
  const parts = [covers === "only" ? "" : count(cards, "card"), covers === "none" ? "" : count(cards, "cover")];
  const paper = perPage === 1 ? size.toUpperCase() : "A4";
  return { what: parts.filter(Boolean).join(" + "), pages: count(pagesFor(cards, perPage, covers).length, `${paper} page`) };
}
