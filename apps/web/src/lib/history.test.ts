import { expect, test } from "bun:test";

import { edit, redo, startHistory, undo } from "./history";

test("typing in one field is one step; another field or a pause starts the next", () => {
  let h = startHistory("");
  h = edit(h, "K", "name", 1000);
  h = edit(h, "Ka", "name", 1100);
  h = edit(h, "Ka!", "city", 1200);
  h = edit(h, "Ka!!", "city", 5000);
  expect(h.past).toEqual(["", "Ka", "Ka!"]);
});

test("undo and redo walk back and forth, and a new change drops the redo", () => {
  let h = edit(edit(startHistory("a"), "b", "x", 1), "c", "y", 2);
  h = undo(undo(h));
  expect(h.now).toBe("a");
  expect(undo(h)).toBe(h);
  h = redo(h);
  expect(h.now).toBe("b");
  h = edit(h, "d", "y", 3);
  expect(redo(h)).toBe(h);
  expect(undo(h).now).toBe("b");
});

test("a change right after undo is its own step", () => {
  let h = edit(startHistory("a"), "b", "x", 1000);
  h = edit(undo(h), "c", "x", 1100);
  expect(undo(h).now).toBe("a");
});
