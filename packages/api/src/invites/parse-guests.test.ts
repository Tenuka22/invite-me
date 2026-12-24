import { expect, test } from "bun:test";

import { parseGuests } from "./parse-guests";

const read = (text: string, existing?: string[]) => parseGuests(text, existing).map((g) => [g.displayName, g.seats, g.problem ? "problem" : g.onList ? "on list" : "ok"]);

test("reads seats however they are written, including spreadsheet columns and Windows lines", () => {
  expect(read("Silva family, 4\r\nPerera family 6\r\n\r\nFernando family\t3\nUncle Ranjith (2)\nJayasinghe family - 5 seats")).toEqual([
    ["Silva family", 4, "ok"],
    ["Perera family", 6, "ok"],
    ["Fernando family", 3, "ok"],
    ["Uncle Ranjith", 2, "ok"],
    ["Jayasinghe family", 5, "ok"],
  ]);
});

test("without a number, two joined names are a couple and one name is one person", () => {
  expect(read("Kasun & Dilini\nNimal and Kamala\nAunty Nirmala\nනිමල් පෙරේරා")).toEqual([
    ["Kasun & Dilini", 2, "ok"],
    ["Nimal and Kamala", 2, "ok"],
    ["Aunty Nirmala", 1, "ok"],
    ["නිමල් පෙරේරා", 1, "ok"],
  ]);
});

test("asks about a family without a number, and seats out of range", () => {
  expect(read("Silva family\nBig group, 51\nNobody, 0\n4").map((g) => g[2])).toEqual(["problem", "problem", "problem", "ok"]);
});

test("spots names already on the list or repeated in the paste", () => {
  expect(read("silva  FAMILY, 4\nKasun\nKasun", ["Silva family"]).map((g) => g[2])).toEqual(["on list", "ok", "on list"]);
});
