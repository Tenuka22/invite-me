import { beforeEach, describe, expect, test } from "bun:test";

import type { Database } from "@invite-me/db";
import { party as partyTable } from "@invite-me/db/schema/invites";

import { autoSeat, claimFirstTable, freeSeats, type Seatable, type Table } from "./seating";
import { createInvitation, createPartiesFor, ensureClient } from "./store";
import { listTables, saveTables, seatParties } from "./tables";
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

async function seatLabels() {
  const rows = await db.select({ id: partyTable.id, seatLabel: partyTable.seatLabel }).from(partyTable);
  return new Map(rows.map((row) => [row.id, row.seatLabel]));
}

describe("the plan", () => {
  test("finds a round table for each seat label a guest already has, with at least ten seats", async () => {
    await guest("Amali", 4, "Table 3");
    expect(await listTables(db, clientId, eventId)).toEqual([{ id: "label:table 3", label: "Table 3", seats: 10, shape: "round" }]);
  });

  test("renaming a table takes its guests along, and removing one unseats them", async () => {
    const amali = await guest("Amali", 2, "Table 1");
    const nimal = await guest("Nimal", 2, "table 2");
    const one = (await listTables(db, clientId, eventId)).find((t) => t.label === "Table 1")!;
    await saveTables(db, clientId, eventId, [{ ...one, label: "Top table" }]);

    const seated = await seatLabels();
    expect(seated.get(amali.id)).toBe("Top table");
    expect(seated.get(nimal.id)).toBeNull();
  });

  test("refuses two tables with the same name, whatever the case", async () => {
    const table = { id: "a", label: "Bride", seats: 8, shape: "round" as const };
    await expect(saveTables(db, clientId, eventId, [table, { ...table, id: "b", label: "bride" }])).rejects.toThrow("same name");
  });

  test("seats guests at a table under its own spelling, and unseats them with null", async () => {
    const amali = await guest("Amali", 2);
    await saveTables(db, clientId, eventId, [{ id: "t", label: "Table 2", seats: 8, shape: "long" }]);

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
