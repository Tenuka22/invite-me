import { beforeEach, describe, expect, test } from "bun:test";

import { sql } from "drizzle-orm";

import type { Database } from "@invite-me/db";

import { DEFAULT_CARD } from "./card";
import { MAX_BULK } from "./party";
import { createInvitation, createPartiesFor, createPartyFor, deleteParty, editParty, ensureClient, listInvitations, listParties, openGuest, recordReply, resolveGuest, respondGuest, setPartyRevoked } from "./store";
import { testDb } from "./test-db";

const KEY = "test-key-that-is-long-enough-for-hmac";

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
  const { db: fresh, addUser } = testDb();
  db = fresh;
  host = await ensureClient(db, addUser());
  stranger = await ensureClient(db, addUser());
  eventId = (await createInvitation(db, host, "beira-dusk", {})).id;
});

const family = (seats: number, displayName = "Silva family") => ({ displayName, invitedAs: "group" as const, groupSize: seats, locale: "en" });

test("a new invitation starts on a Saturday still to come", async () => {
  const { card } = await createInvitation(db, host, "beira-dusk", {});
  const date = new Date(`${card.date}T00:00:00Z`);
  expect(date.getUTCDay()).toBe(6);
  expect(date.getTime()).toBeGreaterThan(Date.now());
});

describe("a guest's open and reply", () => {
  test("opens are counted with their first and last time, and not once the link is off", async () => {
    const party = await createPartyFor(db, KEY, host, { ...family(2), eventId });
    await openGuest(db, KEY, ...link(party.guestPath), 100);
    await openGuest(db, KEY, ...link(party.guestPath), 200);
    await setPartyRevoked(db, KEY, host, party.id, true);
    expect(await openGuest(db, KEY, ...link(party.guestPath), 300)).toEqual({ state: "closed" });
    expect((await listParties(db, KEY, host, eventId))[0]).toMatchObject({ opens: 2, firstOpenedAt: 100, lastOpenedAt: 200 });
  });

  test("a reply that lands as the link is turned off or the seats are cut is not saved", async () => {
    const off = await createPartyFor(db, KEY, host, { ...family(2, "Off"), eventId });
    const cut = await createPartyFor(db, KEY, host, { ...family(2, "Cut"), eventId });
    await db.run(sql`CREATE TRIGGER host_first BEFORE UPDATE OF rsvp ON party WHEN NEW.rsvp = 'yes' BEGIN SELECT RAISE(IGNORE); END`);
    await setPartyRevoked(db, KEY, host, off.id, true);
    expect(await respondGuest(db, KEY, ...link(off.guestPath), "yes", 2)).toEqual({ state: "closed" });
    await expect(respondGuest(db, KEY, ...link(cut.guestPath), "yes", 2)).rejects.toThrow("were reserved");
    expect((await listParties(db, KEY, host, eventId)).map((p) => p.rsvp)).toEqual(["pending", "pending"]);
  });
  test("an open keeps a reply that lands while it is being recorded", async () => {
    const party = await createPartyFor(db, KEY, host, { ...family(2), eventId });
    // Stands in for a reply that lands between the open's read and its write.
    await db.run(sql`CREATE TRIGGER reply_lands BEFORE UPDATE OF opens ON party WHEN NEW.rsvp = 'pending' BEGIN UPDATE party SET rsvp = 'yes', rsvp_by = 'guest', confirmed_seats = 2 WHERE id = NEW.id; END`);
    const opened = await openGuest(db, KEY, ...link(party.guestPath));
    expect(opened).toMatchObject({ state: "open", party: { rsvp: "yes", confirmedSeats: 2 } });
    expect(await open(party.guestPath)).toMatchObject({ state: "open", party: { rsvp: "yes", confirmedSeats: 2 } });
  });
});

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

describe("who is invited", () => {
  const wife = { name: "Nimali", age: "forties" as const, gender: "female" as const };
  const blank = { name: " ", age: null, gender: null };

  test("keeps the people, how they are known and that they are married", async () => {
    const party = await createPartyFor(db, KEY, host, { ...family(4), eventId, relation: "family", married: true, members: [wife, blank, { ...blank, age: "child" }] });
    expect(party).toMatchObject({ relation: "family", married: true, members: [wife, { name: null, age: "child", gender: null }] });
    const edited = await editParty(db, KEY, host, party.id, { displayName: "Silva family", invitedAs: "group", groupSize: 4, relation: "friend", members: [wife] });
    expect(edited).toMatchObject({ relation: "friend", married: false, members: [wife], locale: "en" });
    expect((await editParty(db, KEY, host, party.id, { displayName: "Silva family", invitedAs: "couple", locale: "si" })).locale).toBe("si");
  });

  test("refuses more people than seats", async () => {
    await expect(createPartyFor(db, KEY, host, { ...family(1), eventId, members: [wife, { ...blank, age: "child" }] })).rejects.toThrow("2 people but 1 seat");
  });
});

test("the host records an answer given in person, changes it and clears it", async () => {
  const party = await createPartyFor(db, KEY, host, { ...family(4), eventId, offline: true });
  expect(await recordReply(db, KEY, host, party.id, "yes", 3)).toMatchObject({ offline: true, rsvp: "yes", rsvpBy: "host", confirmedSeats: 3 });
  await expect(recordReply(db, KEY, host, party.id, "yes", 5)).rejects.toThrow("Only 4 seat(s) were reserved");
  expect(await recordReply(db, KEY, host, party.id, "no")).toMatchObject({ rsvp: "no", confirmedSeats: 0 });
  expect(await recordReply(db, KEY, host, party.id, "pending")).toMatchObject({ rsvp: "pending", rsvpBy: null });
  await respondGuest(db, KEY, ...link(party.guestPath), "yes", 2);
  expect((await listParties(db, KEY, host, eventId))[0]).toMatchObject({ rsvpBy: "guest", confirmedSeats: 2 });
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

test("the invitation list counts guests and answers, leaving out links turned off", async () => {
  const { db, addUser } = testDb();
  const userId = addUser();
  const clientId = await ensureClient(db, userId);
  const invitation = await createInvitation(db, clientId, DEFAULT_CARD.preset, {});
  const [answered, , off] = await createPartiesFor(db, KEY, clientId, invitation.id, [
    { displayName: "Silva", invitedAs: "single", locale: "en" },
    { displayName: "Perera", invitedAs: "single", locale: "en" },
    { displayName: "Fernando", invitedAs: "single", locale: "en" },
  ]);
  await recordReply(db, KEY, clientId, answered!.id, "no");
  await setPartyRevoked(db, KEY, clientId, off!.id, true);
  expect((await listInvitations(db, userId))[0]?.guests).toEqual({ total: 2, replied: 1 });
});
