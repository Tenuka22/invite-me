import { expect, test } from "bun:test";

import { type PrintPage, layoutFor, pagesFor, paginate, perPageOptions, placements, summaryOf } from "./print-layout";

test("cards fill each sheet in order, and the last sheet keeps what is left", () => {
  expect(paginate(0, 2)).toEqual([]);
  expect(paginate(5, 2)).toEqual([[0, 1], [2, 3], [4]]);
  expect(paginate(4, 4)).toEqual([[0, 1, 2, 3]]);
});

test("cards-per-sheet choices follow what fits the paper", () => {
  expect(perPageOptions("a6", false)).toEqual([1, 2, 4]);
  expect(perPageOptions("a5", false)).toEqual([1, 2]);
  expect(perPageOptions("a5", true)).toEqual([1, 2]);
  expect(perPageOptions("a4", false)).toEqual([1]);
});

test("a partial last sheet starts at the first slot, not where the full sheet would put it", () => {
  const layout = layoutFor({ size: "a6", landscape: false, marks: false, perPage: 2 });
  const page = (cards: number[]): PrintPage => ({ side: "card", mirrored: false, cards });
  expect(placements(layout, page([4, 5]))).toEqual([
    { index: 4, x: layout.slots[0].x, y: layout.slots[0].y },
    { index: 5, x: layout.slots[1].x, y: layout.slots[1].y },
  ]);
  expect(placements(layout, page([7]))).toEqual([{ index: 7, x: layout.slots[0].x, y: layout.slots[0].y }]);
});

test("each page of covers comes just before the page of its cards", () => {
  const order = (covers: "none" | "too" | "only") => pagesFor(3, 2, covers).map(({ side, cards }) => [side, cards]);
  expect(order("none")).toEqual([["card", [0, 1]], ["card", [2]]]);
  expect(order("too")).toEqual([["cover", [0, 1]], ["card", [0, 1]], ["cover", [2]], ["card", [2]]]);
  expect(order("only")).toEqual([["cover", [0, 1]], ["cover", [2]]]);
});

test("turned over like a page, every cover lies behind its own card, on a part-filled sheet too", () => {
  for (const landscape of [false, true]) {
    for (const size of ["a6", "a5", "a4"] as const) {
      for (const perPage of perPageOptions(size, landscape)) {
        const layout = layoutFor({ size, landscape, marks: perPage === 1, perPage });
        const [cover, card] = pagesFor(perPage === 1 ? 1 : perPage - 1, perPage, "too").map((page) => placements(layout, page));
        cover.forEach((spot, i) => {
          expect(spot.index).toBe(card[i].index);
          expect(spot.y).toBe(card[i].y);
          expect(layout.pageW - spot.x - layout.artW).toBeCloseTo(card[i].x);
        });
      }
    }
  }
});

test("covers printed alone keep the order of the list", () => {
  const layout = layoutFor({ size: "a6", landscape: false, marks: false, perPage: 4 });
  const [covers] = pagesFor(4, 4, "only");
  expect(placements(layout, covers).map(({ x, y }) => ({ x, y }))).toEqual(layout.slots);
});

test("the summary counts what is printed and the pages it takes", () => {
  expect(summaryOf(4, { size: "a5", perPage: 1, covers: "too" })).toEqual({ what: "4 cards + 4 covers", pages: "8 A5 pages" });
  expect(summaryOf(5, { size: "a6", perPage: 4, covers: "too" })).toEqual({ what: "5 cards + 5 covers", pages: "4 A4 pages" });
  expect(summaryOf(1, { size: "a6", perPage: 1, covers: "none" })).toEqual({ what: "1 card", pages: "1 A6 page" });
  expect(summaryOf(3, { size: "a5", perPage: 2, covers: "only" })).toEqual({ what: "3 covers", pages: "2 A4 pages" });
});
