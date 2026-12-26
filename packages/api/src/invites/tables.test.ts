import { beforeEach, describe, expect, test } from "bun:test";

import type { Database } from "@invite-me/db";
import { event, party as partyTable } from "@invite-me/db/schema/invites";

import { type Box, type Floor, type Hall, type Part, type PlacedHall, type Thing, addFloorOn, boundsOf, boxesOn, buildingsOf, doorSide, doorSpot, floorTitle, floorsIn, freeSpot, holds, isWhole, lineUp, overlaps, parseHall, placeHall, placeOf, tableBox, tableSize, tablesFor, wallsOf, wayTo } from "./hall";
import { autoSeat, claimFirstTable, freeSeats, type Seatable, type Table } from "./seating";
import { createInvitation, createPartiesFor, ensureClient, resolveGuest } from "./store";
import { getHall, saveHall, seatParties } from "./tables";
import { testDb } from "./test-db";

const KEY = "test-key-that-is-long-enough-for-hmac";

let db: Database;
let clientId: string;
let strangerClient: string;
let eventId: string;
let owner: string;

beforeEach(async () => {
  const fresh = testDb();
  db = fresh.db;
  owner = fresh.addUser("Binuri");
  const stranger = fresh.addUser("Stranger");
  clientId = await ensureClient(db, owner);
  strangerClient = await ensureClient(db, stranger);
  eventId = (await createInvitation(db, clientId, "beira-dusk", {})).id;
});

/** A guest of `seats` people, seated at `seatLabel` when given. */
async function guest(name: string, seats: number, seatLabel: string | null = null) {
  const invitedAs = seats === 1 ? "single" : seats === 2 ? "couple" : "group";
  const [saved] = await createPartiesFor(db, KEY, clientId, eventId, [
    { displayName: name, invitedAs, groupSize: seats > 2 ? seats : undefined, locale: "en", seatLabel, invitedBy: owner },
  ]);
  return saved!;
}

const FLOORS = parseHall(null).floors;

async function seatLabels() {
  const rows = await db.select({ id: partyTable.id, seatLabel: partyTable.seatLabel }).from(partyTable);
  return new Map(rows.map((row) => [row.id, row.seatLabel]));
}

describe("the plan", () => {
  test("finds a round table for each seat label a guest already has, with at least ten seats", async () => {
    await guest("Amali", 4, "Table 3");
    expect((await getHall(db, clientId, eventId)).tables).toEqual([{ id: "label:table 3", label: "Table 3", seats: 10, shape: "round" }]);
  });

  test("renaming a table takes its guests along, and removing one unseats them", async () => {
    const amali = await guest("Amali", 2, "Table 1");
    const nimal = await guest("Nimal", 2, "table 2");
    const one = (await getHall(db, clientId, eventId)).tables.find((t) => t.label === "Table 1")!;
    await saveHall(db, clientId, eventId, { floors: FLOORS, tables: [{ ...one, label: "Top table" }] });

    const seated = await seatLabels();
    expect(seated.get(amali.id)).toBe("Top table");
    expect(seated.get(nimal.id)).toBeNull();
  });

  test("refuses two tables with the same name, whatever the case", async () => {
    const table = { id: "a", label: "Bride", seats: 8, shape: "round" as const };
    await expect(saveHall(db, clientId, eventId, { floors: FLOORS, tables: [table, { ...table, id: "b", label: "bride" }] })).rejects.toThrow("same name");
  });

  test("seats guests at a table under its own spelling, and unseats them with null", async () => {
    const amali = await guest("Amali", 2);
    await saveHall(db, clientId, eventId, { floors: FLOORS, tables: [{ id: "t", label: "Table 2", seats: 8, shape: "long" }] });

    await seatParties(db, clientId, eventId, [amali.id], "TABLE 2");
    expect((await seatLabels()).get(amali.id)).toBe("Table 2");

    await seatParties(db, clientId, eventId, [amali.id], null);
    expect((await seatLabels()).get(amali.id)).toBeNull();
  });

  test("refuses to seat at a table that is not on the plan", async () => {
    const amali = await guest("Amali", 2);
    await expect(seatParties(db, clientId, eventId, [amali.id], "Nowhere")).rejects.toThrow("Table not found");
  });

  test("never seats a guest of another invitation", async () => {
    const amali = await guest("Amali", 2);
    await expect(seatParties(db, strangerClient, eventId, [amali.id], null)).rejects.toThrow("Party not found");
  });
});

const table = (id: string, seats: number): Table => ({ id, label: id, seats, shape: "round" });
const party = (id: string, seats: number, extra: Partial<Seatable> = {}): Seatable => ({
  id,
  seats,
  confirmedSeats: seats,
  rsvp: "yes",
  revoked: false,
  side: null,
  seatLabel: null,
  ...extra,
});

describe("the hall", () => {
  const floor = (extra: Partial<Floor> = {}): Floor => ({ ...FLOORS[0]!, ...extra });
  const tables = (n: number) => Array.from({ length: n }, (_, i) => table(`Table ${i + 1}`, 10));
  const part = (x: number, y: number, w: number, h: number): Part => ({ id: `${x},${y}`, x, y, w, h });
  /** An L, a T, and a ring around a courtyard. */
  const SHAPES = [[part(0, 0, 12, 6), part(0, 6, 5, 8)], [part(0, 0, 14, 6), part(5, 6, 4, 6)], [part(0, 0, 14, 4), part(0, 4, 4, 6), part(10, 4, 4, 6), part(0, 10, 14, 4)]];
  /** Every pair in each other's way, and everything outside the walls. */
  const wrong = (hall: PlacedHall) =>
    hall.floors.flatMap((room) => {
      const boxes = boxesOn(hall, room.id);
      const outside = (b: Box) => !freeSpotIs(room, b);
      return boxes.filter((a, i) => outside(a) || boxes.some((b, j) => i !== j && overlaps(a, b)));
    });
  const freeSpotIs = (room: Floor, b: Box) => {
    const spot = freeSpot(room, b, []);
    return spot?.x === b.x && spot.y === b.y;
  };

  test("a plan saved as a bare list of tables still opens, on one floor, and every table gets a place", async () => {
    await db.update(event).set({ tables: JSON.stringify([table("A", 8), table("B", 10)]) });
    const hall = await getHall(db, clientId, eventId);
    expect(hall).toEqual({ floors: FLOORS, tables: [table("A", 8), table("B", 10)] });
    expect(wrong(placeHall(hall))).toEqual([]);
  });

  test("keeps floors, doors and tables as they were saved", async () => {
    const door = (id: string, x: number): Thing => ({ id, kind: "entrance", label: "Family entrance", x, y: 11, w: 2, h: 1 });
    const hall: Hall = { floors: [floor({ things: [door("a", 0), door("b", 6)] }), floor({ id: "up", name: "Balcony", parts: SHAPES[0]!, surface: "carpet", things: [] })], tables: [{ ...table("A", 8), floor: "up", x: 7, y: 4 }] };
    await saveHall(db, clientId, eventId, hall);
    expect(await getHall(db, clientId, eventId)).toEqual(hall);
    expect(placeHall(hall)).toEqual(hall as PlacedHall);
  });

  test("refuses a table on a floor that isn't there, and two things with one id", async () => {
    await expect(saveHall(db, clientId, eventId, { floors: FLOORS, tables: [{ ...table("A", 8), floor: "roof", x: 0, y: 0 }] })).rejects.toThrow("floor");
    await expect(saveHall(db, clientId, eventId, { floors: [floor(), floor({ id: "up" })], tables: [] })).rejects.toThrow("own id");
  });

  test("makes a room for any number of tables", () => {
    for (let n = 1; n <= 60; n++) expect(wrong(placeHall({ floors: FLOORS, tables: tables(n) }))).toEqual([]);
  });

  test("lines tables up in a room of any shape, and makes it deeper when they don't fit", () => {
    for (const parts of SHAPES) {
      const placed = placeHall({ floors: [floor({ parts })], tables: [{ ...table("Z", 8), floor: "main", x: 8, y: 8 }] });
      const made = lineUp(placed.floors[0]!, tables(30));
      expect(wrong({ floors: [made.floor], tables: made.tables })).toEqual([]);
    }
  });

  test("leaves placed tables alone when new ones join them", () => {
    const placed = { ...table("A", 8), floor: "main", x: 9, y: 3 };
    const all = placeHall({ floors: FLOORS, tables: [table("B", 8), placed, table("C", 8)] });
    expect(all.tables[1]).toEqual(placed);
    expect(wrong(all)).toEqual([]);
  });

  test("a smaller or extended room keeps everything inside, with its doors in a wall", () => {
    const full = placeHall({ floors: FLOORS, tables: tables(8) });
    for (const change of [{ parts: [part(0, 0, 9, 14)] }, { parts: [part(0, 0, 14, 7)] }, ...SHAPES.map((parts) => ({ parts }))]) {
      const next = placeHall({ floors: [{ ...full.floors[0]!, ...change }], tables: full.tables });
      expect(wrong(next)).toEqual([]);
      const room = next.floors[0]!;
      const door = room.things.find((t) => t.kind === "entrance")!;
      const same = doorSpot(room, { x: door.x + door.w / 2, y: door.y + door.h / 2 }, 2, []);
      expect(same).toMatchObject({ x: door.x, y: door.y, w: door.w, h: door.h });
    }
  });

  test("a door dragged into the room goes to the nearest wall, also round the corner of an L", () => {
    const room = floor({ parts: [part(0, 0, 12, 8), part(0, 8, 8, 4)], things: [] });
    expect(wallsOf(room).map((run) => run.length)).toEqual([6]);
    expect(doorSpot(room, { x: 0.4, y: 6 }, 2, [])).toMatchObject({ side: "left", x: 0, y: 5, w: 1, h: 2 });
    const inner = doorSpot(room, { x: 10, y: 7.4 }, 2, [])!;
    expect(inner).toMatchObject({ side: "bottom", x: 9, y: 7 });
    expect(doorSide(room, inner)).toBe("bottom");
  });

  test("a room extended to the left starts at nought again, with everything moved along", () => {
    const full = placeHall({ floors: FLOORS, tables: tables(4) });
    const room = full.floors[0]!;
    const next = placeHall({ floors: [{ ...room, parts: [...room.parts, part(-4, 2, 4, 5)] }], tables: full.tables });
    expect(boundsOf(next.floors[0]!)).toMatchObject({ x: 0, y: 0, w: boundsOf(room).w + 4 });
    expect(next.tables.map((t) => t.x)).toEqual(full.tables.map((t) => t.x + 4));
    expect(wrong(next)).toEqual([]);
  });

  test("a courtyard has walls of its own, and parts that only meet at a corner are not one room", async () => {
    expect(wallsOf({ parts: SHAPES[2]! }).map((run) => run.length)).toEqual([4, 4]);
    expect(isWhole(SHAPES[2]!)).toBe(true);
    const apart = [part(0, 0, 4, 4), part(4, 4, 4, 4)];
    expect(isWhole(apart)).toBe(false);
    await expect(saveHall(db, clientId, eventId, { floors: [floor({ parts: apart })], tables: [] })).rejects.toThrow("touch");
  });

  test("a guest is led from the door to their table, round the others", () => {
    const hall = placeHall({ floors: FLOORS, tables: tables(12) });
    for (const { label } of hall.tables) {
      const place = placeOf(hall, label.toUpperCase())!;
      const way = wayTo(place)!;
      const mine = tableBox(place.tables.find((t) => t.id === place.id)!);
      const end = way.at(-1)!;
      expect(overlaps({ x: end.x - 0.5, y: end.y - 0.5, w: 1, h: 1 }, { x: mine.x - 0.1, y: mine.y - 0.1, w: mine.w + 0.2, h: mine.h + 0.2 })).toBe(true);
      const others = place.tables.filter((t) => t.id !== place.id).map(tableBox);
      for (let i = 1; i < way.length; i++) {
        for (let n = 0; n <= 20; n++) {
          const at = { x: way[i - 1]!.x + ((way[i]!.x - way[i - 1]!.x) * n) / 20, y: way[i - 1]!.y + ((way[i]!.y - way[i - 1]!.y) * n) / 20, w: 0, h: 0 };
          expect(others.some((box) => overlaps(at, box))).toBe(false);
        }
      }
    }
  });

  test("a walled-in table has no way to it, and one the hall doesn't have has no place", () => {
    const walls: Thing[] = [{ id: "w", kind: "buffet", x: 0, y: 6, w: 12, h: 1 }];
    const hall = placeHall({ floors: [floor({ things: [...FLOORS[0]!.things, ...walls] })], tables: [{ ...table("A", 8), floor: "main", x: 0, y: 2 }] });
    expect(wayTo(placeOf(hall, "A")!)).toBeNull();
    expect(placeOf(hall, "Nowhere")).toBeNull();
  });

  test("a guest's link shows their own table, and never the names of the others", async () => {
    const named = (id: string, label: string, x: number) => ({ id, label, seats: 8, shape: "round" as const, floor: "main", x, y: 4 });
    await saveHall(db, clientId, eventId, { floors: FLOORS, tables: [named("label:difficult cousins", "Difficult cousins", 0), named("b", "Bride's family", 4), named("c", "Table 7", 8)] });
    const [seated, waiting] = [await guest("Amali", 2, "Bride's family"), await guest("Nimal", 2)];
    const read = async (path: string) => {
      const [client, token] = path.split("/").slice(2) as [string, string];
      const [id, secret] = token.split(".") as [string, string];
      const result = await resolveGuest(db, KEY, client, id, secret);
      return result.state === "open" ? result.party : null;
    };
    const party = await read(seated.guestPath);
    expect(party!.table!.tables.map((t) => t.label)).toEqual(["", "Bride's family", "Table 7"]);
    expect(party!.table!.tables[Number(party!.table!.id)]!.label).toBe("Bride's family");
    expect(JSON.stringify(party).toLowerCase()).not.toContain("cousins");
    expect((await read(waiting.guestPath))!.table).toBeNull();
  });

  test("a guest sees the plan the host sees, also before any hall was drawn", async () => {
    await guest("Nimal", 2, "Table 1");
    const amali = await guest("Amali", 2, "Table 2");
    const [client, token] = amali.guestPath.split("/").slice(2) as [string, string];
    const [id, secret] = token.split(".") as [string, string];
    const result = await resolveGuest(db, KEY, client, id, secret);
    const host = placeHall(await getHall(db, clientId, eventId));
    const spots = (list: readonly { label: string; x: number; y: number }[]) => list.map(({ label, x, y }) => ({ label, x, y }));
    expect(result.state === "open" && spots(result.party.table!.tables)).toEqual(spots(host.tables));
  });

  test("the bigger the table, the more floor it takes, and the one that grew steps aside", () => {
    expect([10, 16, 30].map((seats) => tableSize({ shape: "round", seats }).w)).toEqual([2, 3, 5]);
    expect(tableSize({ shape: "long", seats: 20, turned: true })).toEqual({ w: 2, h: 4 });
    const grown = { ...table("A", 30), floor: "main", x: 0, y: 4 };
    const beside = { ...table("B", 10), floor: "main", x: 2, y: 4 };
    const hall = placeHall({ floors: FLOORS, tables: [grown, beside] }, "A");
    expect(hall.tables[1]).toEqual(beside);
    expect(overlaps(tableBox(hall.tables[0]!), tableBox(beside))).toBe(false);
  });

  test("a taken spot gives the nearest free one, and a full floor gives none", () => {
    const room = floor({ parts: [part(0, 0, 6, 6)], things: [] });
    const box = { x: 2, y: 2, w: 2, h: 2 };
    expect(freeSpot(room, box, [])).toEqual({ x: 2, y: 2 });
    expect(overlaps({ ...box, ...freeSpot(room, box, [box])! }, box)).toBe(false);
    expect(freeSpot(room, box, [{ x: 0, y: 0, w: 6, h: 6 }])).toBeNull();
  });

  test("suggests enough tables for every family to sit together, and a bigger one for a bigger family", () => {
    const families = [party("big", 14), ...Array.from({ length: 9 }, (_, i) => party(`f${i}`, 6)), party("no", 5, { rsvp: "no" })];
    const tables = tablesFor([], families, { seats: 10, shape: "round" });
    expect(autoSeat(tables, families).leftOut).toEqual([]);
    expect(tables.map((t) => t.seats).filter((seats) => seats !== 10)).toEqual([14]);
    expect(tablesFor(tables, families, { seats: 10, shape: "round" })).toEqual(tables);
  });

  test("takes more guests off their tables than one statement can name", async () => {
    await saveHall(db, clientId, eventId, { floors: FLOORS, tables: [table("A", 50)] });
    const guests = Array.from({ length: 95 }, (_, i) => ({ displayName: `Guest ${i}`, invitedAs: "single" as const, locale: "en", seatLabel: "A", invitedBy: owner }));
    const seated = await createPartiesFor(db, KEY, clientId, eventId, guests);
    await seatParties(db, clientId, eventId, seated.map((p) => p.id), null);
    expect([...(await seatLabels()).values()].every((label) => label === null)).toBe(true);
  });
});

describe("auto seating", () => {
  test("keeps each party together and takes the largest first", () => {
    const seating = autoSeat([table("A", 4), table("B", 4)], [party("p2", 2), party("p3", 3)]);
    expect(seating.placed).toEqual([
      { partyId: "p3", label: "A" },
      { partyId: "p2", label: "B" },
    ]);
    expect(seating.leftOut).toEqual([]);
  });

  test("fills the table with the least room left over", () => {
    const seating = autoSeat([table("A", 10), table("B", 4)], [party("p", 3)]);
    expect(seating.placed).toEqual([{ partyId: "p", label: "B" }]);
  });

  test("leaves out parties that cannot fit, and those not coming", () => {
    const seating = autoSeat([table("A", 2)], [party("big", 3), party("no", 1, { rsvp: "no" }), party("gone", 1, { revoked: true })]);
    expect(seating.placed).toEqual([]);
    expect(seating.leftOut).toEqual(["big"]);
  });

  test("counts the seats of guests already at a table", () => {
    const seating = autoSeat([table("A", 4)], [party("seated", 3, { seatLabel: "A" }), party("new", 2)]);
    expect(seating.placed).toEqual([]);
    expect(seating.leftOut).toEqual(["new"]);
  });

  test("prefers a table that already has their side", () => {
    const seating = autoSeat([table("A", 3), table("B", 6)], [party("seated", 2, { side: 1, seatLabel: "B" }), party("new", 3, { side: 1 })]);
    expect(seating.placed).toEqual([{ partyId: "new", label: "B" }]);
  });
});

describe("first-fit claim for the add window", () => {
  test("takes the first table in plan order that has room", () => {
    const tables = [table("A", 4), table("B", 4)];
    const free = freeSeats(tables, []);
    expect(claimFirstTable(tables, free, 3)?.label).toBe("A");
    expect(claimFirstTable(tables, free, 3)?.label).toBe("B");
  });

  test("counts the seats of guests already at a table", () => {
    const tables = [table("A", 4), table("B", 4)];
    const free = freeSeats(tables, [party("seated", 2, { seatLabel: "A" })]);
    expect(claimFirstTable(tables, free, 3)?.label).toBe("B");
    expect(claimFirstTable(tables, free, 3)).toBeNull();
  });
});

describe("a venue of several buildings", () => {
  const garden: Floor = { id: "lawn", name: "Lawn", building: "garden", parts: [{ id: "g", x: 0, y: 0, w: 10, h: 8 }], surface: "grass", things: [] };
  const venue = (change: Partial<Hall> = {}): Hall => ({
    floors: [...FLOORS, garden],
    tables: [
      { ...table("Table 1", 8), floor: "main", x: 2, y: 4 },
      { ...table("Table 2", 8), floor: "lawn", x: 2, y: 2 },
    ],
    buildings: [
      { id: "house", name: "Big house", x: 0, y: 0, turn: 0 },
      { id: "garden", name: "Garden", x: 20, y: 4, turn: 1 },
    ],
    paths: [{ id: "p", width: 1, points: [{ x: 6, y: 12.5 }, { x: 20, y: 12 }] }],
    ...change,
  });

  test("a hall saved before there were buildings opens as one, and its floors keep their plain names", () => {
    const old = parseHall(JSON.stringify({ floors: FLOORS, tables: [] }));
    expect(buildingsOf(old).length).toBe(1);
    expect(floorsIn(old, buildingsOf(old)[0].id)).toEqual(FLOORS);
    expect(floorTitle(old, FLOORS[0]!)).toBe("Main hall");
  });

  test("laying it out and saving it keep the buildings and the paths", async () => {
    const placed = placeHall(venue());
    expect([placed.buildings, placed.paths]).toEqual([venue().buildings, venue().paths]);
    await saveHall(db, clientId, eventId, placed);
    expect(await getHall(db, clientId, eventId)).toEqual(placed);
    // A floor that names no building stands in the first.
    expect(floorsIn(placed, "house").map((f) => f.id)).toEqual(["main"]);
    expect(floorTitle(placed, garden)).toBe("Garden, Lawn");
  });

  test("building on to the left leaves the building where it stands, and the floor knows how far it reaches out", () => {
    const wider = venue({ floors: [...FLOORS, { ...garden, parts: [...garden.parts, { id: "h", x: -3, y: 2, w: 3, h: 4 }] }] });
    const placed = placeHall(wider);
    expect(boundsOf(placed.floors[1]!)).toMatchObject({ x: 0, y: 0, w: 13 });
    expect(placed.buildings).toEqual(venue().buildings);
    expect(placed.floors[1]!.at).toEqual({ x: -3, y: 0 });
    expect(placed.tables[1]).toMatchObject({ x: 5, y: 2 });
  });

  test("refuses a building without a floor, a floor in no building, and too many floors in one", async () => {
    const refused = (hall: Hall) => expect(saveHall(db, clientId, eventId, hall)).rejects;
    await refused(venue({ floors: FLOORS, tables: [] })).toThrow("Every building needs a floor");
    await refused(venue({ floors: [...FLOORS, garden, { ...garden, id: "x", building: "nowhere" }] })).toThrow("isn't there");
    await refused(venue({ floors: [...FLOORS, ...Array.from({ length: 7 }, (_, i) => ({ ...garden, id: `f${i}` }))], tables: [] })).toThrow("at most 6 floors");
  });

  test("a guest is told the building only when there is more than one", () => {
    expect(placeOf(venue(), "Table 2")).toMatchObject({ building: "Garden", floors: 1, floor: { id: "lawn" } });
    expect(placeOf({ floors: FLOORS, tables: venue().tables.slice(0, 1) }, "Table 1")!.building).toBeNull();
  });
});

describe("floors on top of each other", () => {
  const upper = (at?: { x: number; y: number }): Floor => ({ id: "up", name: "Floor 2", ...(at && { at }), parts: [{ id: "u", x: 0, y: 0, w: 12, h: 12 }], surface: "wood", things: [] });
  /** Where a floor's walls are in its building, whatever its own corner is. */
  const inBuilding = ({ at = { x: 0, y: 0 }, ...floor }: Floor) => {
    const { x, y, w, h } = boundsOf(floor);
    return { x: x + at.x, y: y + at.y, w, h };
  };
  const extendLeft = (hall: PlacedHall, id: string, by: number): Hall => ({
    ...hall,
    floors: hall.floors.map((f) => (f.id === id ? { ...f, parts: [...f.parts, { id: crypto.randomUUID(), x: -by, y: 2, w: by, h: 4 }] } : f)),
  });

  test("extending one of them to the left or upwards moves none of them, however often", () => {
    let hall = placeHall({ floors: [...FLOORS, upper()], tables: [] });
    hall = placeHall(extendLeft(hall, "main", 4));
    expect(hall.floors.map(inBuilding)).toEqual([{ x: -4, y: 0, w: 16, h: 12 }, { x: 0, y: 0, w: 12, h: 12 }]);
    hall = placeHall(extendLeft(hall, "up", 2));
    hall = placeHall(extendLeft(hall, "main", 3));
    expect(hall.floors.map(inBuilding)).toEqual([{ x: -7, y: 0, w: 19, h: 12 }, { x: -2, y: 0, w: 14, h: 12 }]);
    // On its own plan every floor still starts at nought.
    for (const floor of hall.floors) expect(boundsOf(floor)).toMatchObject({ x: 0, y: 0 });
    expect(parseHall(JSON.stringify(hall))).toEqual(hall as Hall);
  });

  test("only the lowest floor has an entrance: a new floor has stairs, one right above the other", () => {
    const start = placeHall({ floors: FLOORS, tables: [table("A", 8), table("B", 8)] });
    const made = addFloorOn(start, "main");
    const hall = placeHall(made.hall);
    const [low, high] = hall.floors as [Floor, Floor];
    const kinds = (floor: Floor) => floor.things.map((thing) => thing.kind).sort();
    expect([kinds(low), kinds(high)]).toEqual([["entrance", "stage", "stairs"], ["stairs"]]);
    const stairs = (floor: Floor) => {
      const { x, y, w, h } = floor.things.find((thing) => thing.kind === "stairs")!;
      const at = floor.at ?? { x: 0, y: 0 };
      return { x: x + at.x, y: y + at.y, w, h };
    };
    expect(stairs(high)).toEqual(stairs(low));
    // Nothing that stood there had to move.
    expect(hall.tables).toEqual(start.tables);
    // A third floor goes on with the same stairs.
    const taller = placeHall(addFloorOn(hall, "main").hall);
    expect(taller.floors.map(stairs)).toEqual([stairs(low), stairs(low), stairs(low)]);
  });

  test("an entrance saved upstairs becomes stairs once, and a guest there is led from them", () => {
    const door: Thing = { id: "door", kind: "entrance", x: 5, y: 11, w: 2, h: 1 };
    const hall = placeHall({ floors: [...FLOORS, { ...upper(), things: [door] }], tables: [{ ...table("Up", 8), floor: "up", x: 1, y: 1 }] });
    expect(hall.floors.map((f) => f.things.filter((t) => t.kind === "stairs").length)).toEqual([1, 1]);
    expect(hall.floors[1]!.things.some((t) => t.kind === "entrance")).toBe(false);
    expect(placeHall(hall)).toEqual(hall);
    const way = wayTo(placeOf(hall, "Up")!)!;
    const { x, y, w, h } = hall.floors[1]!.things[0]!;
    expect(overlaps({ x: way[0]!.x - 0.5, y: way[0]!.y - 0.5, w: 1, h: 1 }, { x: x - 0.1, y: y - 0.1, w: w + 0.2, h: h + 0.2 })).toBe(true);
    // Taken away by the host, they stay away.
    const without = { ...hall, floors: hall.floors.map((f) => ({ ...f, things: f.things.filter((t) => t.kind !== "stairs") })) };
    expect(placeHall(without).floors.every((f) => f.things.every((t) => t.kind !== "stairs"))).toBe(true);
  });

  test("a room can't be made smaller than what stands in it needs", () => {
    const hall = placeHall({ floors: FLOORS, tables: Array.from({ length: 8 }, (_, i) => table(`Table ${i + 1}`, 10)) });
    const room = hall.floors[0]!.parts[0]!;
    const sized = (w: number, h: number): Hall => ({ ...hall, floors: [{ ...hall.floors[0]!, parts: [{ ...room, w, h }] }] });
    expect(holds(sized(room.w - 1, room.h), "main")).toBe(true);
    // Deep enough for the tables, but the stage is wider than that.
    expect(holds(sized(4, 30), "main")).toBe(false);
    expect(holds(sized(6, 6), "main")).toBe(false);
    expect(holds(sized(room.w + 3, room.h), "main")).toBe(true);
  });
});
