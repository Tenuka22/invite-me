import { beforeEach, describe, expect, test } from "bun:test";

import type { Database } from "@invite-me/db";

import { createInvitation, ensureClient } from "./store";
import { testDb } from "./test-db";
import { assertRoom, raiseLimit } from "./village";
import { createPartyFor, setPartyRevoked } from "./store";

const KEY = "test-key-that-is-long-enough-for-hmac";

let db: Database;
let clientId: string;
let eventId: string;

beforeEach(async () => {
  const fresh = testDb();
  db = fresh.db;
  clientId = await ensureClient(db, fresh.addUser());
  eventId = (await createInvitation(db, clientId, "beira-dusk", {})).id;
});

/** `count` families of 50 on one side. */
async function fill(side: 1 | 2 | null, count: number) {
  const ids = [];
  for (let i = 0; i < count; i++) ids.push((await createPartyFor(db, KEY, clientId, { displayName: `Family ${side} ${i}`, invitedAs: "group", groupSize: 50, locale: "en", eventId, side })).id);
  return ids;
}

const room = (side: 1 | 2 | null, seats: number, replacing?: string) => assertRoom(db, eventId, [{ side, seats }], replacing);

describe("a side", () => {
  test("holds 150 seats, then 50 more each time it is raised", async () => {
    await fill(1, 2);
    await room(1, 50);
    await expect(room(1, 51)).rejects.toMatchObject({ code: "VILLAGE_FULL", village: { side: 1, limit: 150 } });
    await room(2, 150);
    await raiseLimit(db, eventId, 1);
    await room(1, 100);
    await expect(room(1, 101)).rejects.toMatchObject({ village: { side: 1, limit: 200 } });
  });

  test("that is already over can still be edited, but not grown", async () => {
    const [first] = await fill(1, 4);
    await room(1, 50, first);
    await room(1, 10, first);
    await expect(room(1, 51, first)).rejects.toThrow("full");
  });

  test("does not count guests whose link is off", async () => {
    const [first] = await fill(1, 3);
    await setPartyRevoked(db, KEY, clientId, first!, true);
    await room(1, 50);
  });
});

describe("the wedding", () => {
  test("holds 300 seats, counting guests nobody has put on a side", async () => {
    await fill(1, 2);
    await fill(2, 2);
    await fill(null, 2);
    await expect(room(null, 1)).rejects.toMatchObject({ village: { side: null, limit: 300 } });
    await raiseLimit(db, eventId, null);
    await room(null, 50);
    await expect(room(null, 51)).rejects.toMatchObject({ village: { side: null, limit: 350 } });
  });
});
