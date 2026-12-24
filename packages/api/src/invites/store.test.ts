import { Database as SqliteDatabase } from "bun:sqlite";
import { beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { Database } from "@invite-me/db";
import { drizzle } from "drizzle-orm/bun-sqlite";

import { MAX_BULK } from "./party";
import { createInvitation, createPartiesFor, createPartyFor, deleteParty, editParty, ensureClient, listParties, resolveGuest, respondGuest, setPartyRevoked } from "./store";

const KEY = "test-key-that-is-long-enough-for-hmac";
const MIGRATIONS = join(import.meta.dir, "../../../db/src/migrations");

let db: Database;
let host: string;
let eventId: string;
let stranger: string;

const link = (path: string) => {
  const [, , clientId, token] = path.split("/") as [string, string, string, string];
  const [id, secret] = token.split(".") as [string, string];
  return [clientId, id, secret] as const;
};
const open = (path: string) => resolveGuest(db, KEY, ...link(path));

beforeEach(async () => {
  const sqlite = new SqliteDatabase(":memory:");
  for (const dir of readdirSync(MIGRATIONS).filter((d) => /^\d/.test(d)).sort()) sqlite.exec(readFileSync(join(MIGRATIONS, dir, "migration.sql"), "utf8"));
  // D1 runs a batch in one round trip; SQLite in memory runs the same statements one by one.
  db = Object.assign(drizzle({ client: sqlite }), { batch: (queries: PromiseLike<unknown>[]) => Promise.all(queries) }) as unknown as Database;
  const user = () => {
    const id = crypto.randomUUID();
    sqlite.run("INSERT INTO user (id, name, email) VALUES (?, 'Host', ?)", [id, `${id}@example.com`]);
    return id;
  };
  host = await ensureClient(db, user());
  stranger = await ensureClient(db, user());
  eventId = (await createInvitation(db, host, "beira-dusk", {})).id;
});

const family = (seats: number, displayName = "Silva family") => ({ displayName, invitedAs: "group" as const, groupSize: seats, locale: "en" });

describe("editing a guest", () => {
  test("keeps the link and reply, and lowers the reply to the new seats", async () => {
    const party = await createPartyFor(db, KEY, host, { ...family(5), eventId });
    await respondGuest(db, KEY, ...link(party.guestPath), "yes", 5);
    const edited = await editParty(db, KEY, host, party.id, { displayName: " Perera family ", invitedAs: "group", groupSize: 3 });
    expect(edited).toMatchObject({ displayName: "Perera family", seats: 3, rsvp: "yes", confirmedSeats: 3, guestPath: party.guestPath });
    const more = await editParty(db, KEY, host, party.id, { displayName: "Perera family", invitedAs: "group", groupSize: 6 });
    expect(more.confirmedSeats).toBe(3);
  });

  test("refuses bad input and another host's guest", async () => {
    const party = await createPartyFor(db, KEY, host, { ...family(5), eventId });
    expect(() => editParty(db, KEY, host, party.id, { displayName: "  ", invitedAs: "single" })).toThrow("Name must be");
    await expect(editParty(db, KEY, stranger, party.id, { displayName: "X", invitedAs: "single" })).rejects.toThrow("not found");
    expect((await listParties(db, KEY, host, eventId))[0]).toMatchObject({ displayName: "Silva family", seats: 5 });
  });
});

test("a removed guest's link closes, and only their host can remove them", async () => {
  const party = await createPartyFor(db, KEY, host, { ...family(2), eventId });
  await expect(deleteParty(db, stranger, party.id)).rejects.toThrow("not found");
  expect((await open(party.guestPath)).state).toBe("open");
  await deleteParty(db, host, party.id);
  expect((await open(party.guestPath)).state).toBe("closed");
  expect(await listParties(db, KEY, host, eventId)).toEqual([]);
});

test("a link that was turned off works again with its reply once turned back on", async () => {
  const party = await createPartyFor(db, KEY, host, { ...family(4), eventId });
  await respondGuest(db, KEY, ...link(party.guestPath), "yes", 4);
  await setPartyRevoked(db, KEY, host, party.id, true);
  expect((await open(party.guestPath)).state).toBe("closed");
  await expect(setPartyRevoked(db, KEY, stranger, party.id, false)).rejects.toThrow("not found");
  const back = await setPartyRevoked(db, KEY, host, party.id, false);
  expect(back).toMatchObject({ guestPath: party.guestPath, rsvp: "yes", confirmedSeats: 4 });
  expect((await open(party.guestPath)).state).toBe("open");
});

describe("adding many guests", () => {
  test("saves a full batch with separate links", async () => {
    const saved = await createPartiesFor(db, KEY, host, eventId, Array.from({ length: MAX_BULK }, (_, i) => family((i % 5) + 1, `Family ${i}`)));
    expect(saved.map((p) => p.displayName)).toEqual(Array.from({ length: MAX_BULK }, (_, i) => `Family ${i}`));
    expect(new Set(saved.map((p) => p.guestPath)).size).toBe(MAX_BULK);
    expect(await listParties(db, KEY, host, eventId)).toHaveLength(MAX_BULK);
  });

  test("saves nobody when one guest is invalid or the invitation is another host's", async () => {
    await expect(createPartiesFor(db, KEY, host, eventId, [family(2), family(0)])).rejects.toThrow("Group size");
    await expect(createPartiesFor(db, KEY, stranger, eventId, [family(2)])).rejects.toThrow("not found");
    expect(await listParties(db, KEY, host, eventId)).toEqual([]);
  });
});
