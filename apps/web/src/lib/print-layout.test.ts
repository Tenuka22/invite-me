import { expect, test } from "bun:test";

import { layoutFor, paginate, perPageOptions, placements } from "./print-layout";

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
  expect(placements(layout, [4, 5])).toEqual([
    { index: 4, x: layout.slots[0].x, y: layout.slots[0].y },
    { index: 5, x: layout.slots[1].x, y: layout.slots[1].y },
  ]);
  expect(placements(layout, [7])).toEqual([{ index: 7, x: layout.slots[0].x, y: layout.slots[0].y }]);
});
