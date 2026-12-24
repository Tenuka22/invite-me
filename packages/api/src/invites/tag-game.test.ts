import { describe, expect, test } from "bun:test";

import type { Member, Side } from "./party";
import { runnerCounts, runnersFor, tagScore } from "./tag-game";

let made = 0;
function guest(side: Side | null, confirmedSeats: number, more: Partial<Parameters<typeof tagScore>[0][number]> = {}) {
  made += 1;
  return { id: `g${made}`, displayName: `Guest ${made}`, members: [] as Member[], side, rsvp: "yes" as const, confirmedSeats, revoked: false, ...more };
}

describe("the winner", () => {
  test("is the side with more people coming, not more families", () => {
    expect(tagScore([guest(1, 1), guest(1, 1), guest(1, 1), guest(2, 5)])).toEqual({ one: 3, two: 5, unassigned: 0, winner: 2, lead: 2 });
    expect(tagScore([guest(1, 4), guest(2, 1), guest(2, 1)])).toMatchObject({ winner: 1, lead: 2 });
  });

  test("is a draw when both bring the same number, and nobody until someone is coming", () => {
    expect(tagScore([guest(1, 2), guest(1, 1), guest(2, 3)])).toMatchObject({ winner: "draw", lead: 0 });
    expect(tagScore([])).toMatchObject({ winner: null });
    expect(tagScore([guest(null, 4)])).toEqual({ one: 0, two: 0, unassigned: 4, winner: null, lead: 0 });
  });

  test("ignores links turned off, other answers and guests with no side", () => {
    const guests = [guest(1, 1), guest(2, 6, { revoked: true }), guest(2, 0, { rsvp: "maybe" }), guest(2, 0, { rsvp: "no" }), guest(2, 0, { rsvp: "pending" }), guest(null, 9)];
    expect(tagScore(guests)).toEqual({ one: 1, two: 0, unassigned: 9, winner: 1, lead: 1 });
  });
});

describe("the runners", () => {
  test("never change who is ahead when there are too many to show", () => {
    for (const [one, two] of [[300, 299], [299, 300], [300, 300], [312, 1], [1, 312], [300, 0], [25, 24], [24, 23], [48, 47], [150, 149]] as const) {
      const [a, b] = runnerCounts({ one, two });
      expect(Math.max(a, b)).toBeLessThanOrEqual(24);
      expect([one, two, Math.sign(a - b)]).toEqual([one, two, Math.sign(one - two)]);
      expect([one, two, a > 0, b > 0]).toEqual([one, two, one > 0, two > 0]);
    }
  });

  test("are one for each person coming, by name when it is certain who that is", () => {
    const members: Member[] = [{ name: "Nilu", age: null, gender: null }, { name: null, age: "child", gender: null }];
    const names = (confirmedSeats: number) => runnersFor([guest(1, confirmedSeats, { displayName: "Silva family", members })]).map((r) => r.name);
    expect(names(3)).toEqual(["Nilu", "Silva family", "Silva family"]);
    expect(names(1)).toEqual(["Silva family"]);
  });

  test("have different ids, and always include a family that just said yes", () => {
    const guests = [guest(1, 50), guest(2, 40), guest(1, 3, { id: "new" })];
    const runners = runnersFor(guests, new Set(["new"]));
    expect(new Set(runners.map((r) => r.id)).size).toBe(runners.length);
    expect(runners.filter((r) => r.partyId === "new")).toHaveLength(3);
    expect(runnersFor(guests).some((r) => r.partyId === "new")).toBe(false);
  });
});
