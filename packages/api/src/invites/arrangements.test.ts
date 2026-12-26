import { expect, test } from "bun:test";

import { arrange, headline } from "./arrangements";
import { type CreatePartyInput, type Member, type Party, createParty, setRsvp } from "./party";

const person = (age: Member["age"], gender: Member["gender"], name: string | null = null): Member => ({ name, age, gender });
const guest = (input: Partial<CreatePartyInput>): Party => createParty({ id: "p", eventId: "e", displayName: "Guest", invitedAs: "single", locale: "en", ...input });
const family = (members: Member[], groupSize = members.length, more: Partial<CreatePartyInput> = {}) => guest({ invitedAs: "group", groupSize, ageGroup: "family", members, ...more });
const yes = (party: Party, count = party.seats, by: "guest" | "host" = "guest") => setRsvp(party, "yes", count, by);
const maybe = (party: Party) => setRsvp(party, "maybe");

const FOUR = [person("adult", "male"), person("adult", "female"), person("child", "male"), person("child", "female")];

test("a whole family counts each person once, in the caterer's groups", () => {
  const { people, coming } = arrange([yes(family([...FOUR, person("elder", "female"), person("teen", "male")]))]);
  expect(coming).toBe(6);
  expect(headline(people.coming)).toEqual({ women: 2, men: 1, adults: 0, teens: 1, children: 2, unknown: 0 });
  expect(people.coming.elder.female).toBe(1);
});

test("when only some come, counts what is certain and leaves the rest unknown", () => {
  const { people, coming, tables } = arrange([yes(family(FOUR), 3)]);
  expect(coming).toBe(3);
  expect(headline(people.coming)).toEqual({ women: 0, men: 0, adults: 1, teens: 0, children: 1, unknown: 1 });
  expect(tables[0]!.guests[0]).toMatchObject({ untold: 3 });

  // Whoever stays home, five grown women send grown women.
  const same = arrange([yes(family(Array.from({ length: 5 }, () => person("adult", "female"))), 3)]);
  expect(headline(same.people.coming).women).toBe(3);
  expect(same.tables[0]!.guests[0]).toMatchObject({ untold: 0 });

  // One of a couple is an adult, but not known to be the man or the woman.
  const one = arrange([yes(guest({ invitedAs: "couple", members: FOUR.slice(0, 2) }), 1)]);
  expect(headline(one.people.coming)).toEqual({ women: 0, men: 0, adults: 1, teens: 0, children: 0, unknown: 0 });
});

test("the described people never outnumber the people coming, for any head count", () => {
  const mixed = [...FOUR, person("adult", null), person(null, "male"), person("elder", "female")];
  for (const seats of [7, 9]) {
    for (let count = 1; count <= seats; count++) {
      const { people } = arrange([yes(family(mixed, seats), count)]);
      const cells = Object.values(people.coming).flatMap((row) => Object.values(row));
      expect(cells.reduce((a, b) => a + b, 0)).toBe(count);
      expect(Math.min(...cells)).toBe(0);
    }
  }
});

test("seats without details stay unknown", () => {
  const { people, tables } = arrange([yes(family([person("adult", "female")], 4)), yes(family([], 2, { ageGroup: "adult" }))]);
  expect(headline(people.coming)).toEqual({ women: 1, men: 0, adults: 0, teens: 0, children: 0, unknown: 5 });
  expect(tables[0]!.guests.map((g) => g.untold)).toEqual([3, 2]);
});

test("singles and couples from before the people list use their own age and gender", () => {
  const { people, tables } = arrange([
    yes(guest({ ageGroup: "elder", gender: "female" })),
    yes(guest({ invitedAs: "couple", ageGroup: "forties", gender: "male" })),
    yes(guest({})),
  ]);
  expect(people.coming.elder.female).toBe(1);
  // The husband is known; nobody said the other person's gender.
  expect(people.coming.forties).toEqual({ female: 0, male: 1, unknown: 1 });
  expect(people.coming.unknown.unknown).toBe(1);
  expect(tables[0]!.guests.filter((g) => g.untold > 0)).toHaveLength(2);
});

test("answers the host recorded and guests invited in person count like any other", () => {
  const offline = guest({ offline: true, ageGroup: "adult", gender: "male" });
  const result = arrange([yes(offline, 1, "host"), setRsvp(family(FOUR, 4, { offline: true }), "maybe", undefined, "host"), guest({ offline: true, invitedAs: "couple" })]);
  expect(result).toMatchObject({ coming: 1, maybe: 4, waiting: { guests: 1, seats: 2 } });
  expect(headline(result.people.maybe)).toMatchObject({ women: 1, men: 1, children: 2 });
});

test("guests who can't come and guests whose link is off are left out", () => {
  const result = arrange([{ ...yes(family(FOUR)), revoked: true }, { ...guest({}), revoked: true }, setRsvp(guest({ seatLabel: "Table 1" }), "no")]);
  expect(result).toMatchObject({ coming: 0, maybe: 0, waiting: { guests: 0, seats: 0 }, sides: [], relations: [], tables: [] });
});

test("splits by side, relation and table, and every split adds up to the total", () => {
  const result = arrange([
    yes(family(FOUR, 4, { side: 1, relation: "family", seatLabel: "Table 10" })),
    yes(family(FOUR, 4, { side: 2, relation: "friend", seatLabel: " table  2 " }), 3),
    maybe(guest({ side: 2, relation: "friend", seatLabel: "Table 2" })),
    yes(guest({})),
  ]);
  expect(result.sides).toEqual([
    { side: 1, coming: 4, maybe: 0 },
    { side: 2, coming: 3, maybe: 1 },
    { side: null, coming: 1, maybe: 0 },
  ]);
  expect(result.relations.map((r) => [r.relation, r.coming, r.maybe])).toEqual([
    ["family", 4, 0],
    ["friend", 3, 1],
    [null, 1, 0],
  ]);
  expect(result.tables.map((t) => [t.label, t.coming, t.maybe, t.guests.length])).toEqual([
    ["table  2", 3, 1, 2],
    ["Table 10", 4, 0, 1],
    [null, 1, 0, 1],
  ]);
  for (const split of [result.sides, result.relations, result.tables]) {
    expect(split.reduce((n, t) => n + t.coming, 0)).toBe(result.coming);
    expect(split.reduce((n, t) => n + t.maybe, 0)).toBe(result.maybe);
  }
});
