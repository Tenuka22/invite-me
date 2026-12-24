import { beforeEach, describe, expect, test } from "bun:test";

import type { Database } from "@invite-me/db";

import { DEFAULT_CARD } from "./card";
import { acceptPartnerLink, accessInvitation, accessParty, createPartnerLink, listPeople, ownInvitation, readPartnerLink, removePartner } from "./partners";
import { createInvitation, createPartyFor, deleteInvitation, ensureClient, getInvitation, listInvitations, listParties, saveInvitation } from "./store";
import { testDb } from "./test-db";

const KEY = "test-key-that-is-long-enough-for-hmac";
const DAY = 86_400_000;

let db: Database;
let owner: string;
let partner: string;
let stranger: string;
let eventId: string;

const secretOf = (path: string) => path.slice(path.indexOf(".") + 1);
async function letIn(userId: string) {
  const { path } = await createPartnerLink(db, owner, eventId);
  await acceptPartnerLink(db, userId, eventId, secretOf(path));
}

beforeEach(async () => {
  const fresh = testDb();
  db = fresh.db;
  [owner, partner, stranger] = [fresh.addUser("Binuri"), fresh.addUser("Sameera"), fresh.addUser("Stranger")] as [string, string, string];
  eventId = (await createInvitation(db, await ensureClient(db, owner), "beira-dusk", {})).id;
});

describe("a partner link", () => {
  test("shows what it is for, then lets one person in, once", async () => {
    const { path } = await createPartnerLink(db, owner, eventId);
    const secret = secretOf(path);
    expect(await readPartnerLink(db, partner, eventId, secret)).toEqual({ state: "open", names: [DEFAULT_CARD.name1, DEFAULT_CARD.name2], from: "Binuri" });
    await acceptPartnerLink(db, partner, eventId, secret);
    expect(await readPartnerLink(db, partner, eventId, secret)).toEqual({ state: "member" });
    await expect(acceptPartnerLink(db, stranger, eventId, secret)).rejects.toThrow("already used");
    expect(await readPartnerLink(db, stranger, eventId, secret)).toEqual({ state: "closed" });
  });

  test("stops after a week, when a newer one is made, and with a wrong secret", async () => {
    const first = secretOf((await createPartnerLink(db, owner, eventId)).path);
    await expect(acceptPartnerLink(db, partner, eventId, first, Date.now() + 7 * DAY + 1000)).rejects.toThrow("expired");
    const second = secretOf((await createPartnerLink(db, owner, eventId)).path);
    await expect(acceptPartnerLink(db, partner, eventId, first)).rejects.toThrow("expired");
    await expect(acceptPartnerLink(db, partner, eventId, "guess")).rejects.toThrow("expired");
    await acceptPartnerLink(db, partner, eventId, second);
  });

  test("opened by the owner does not use it up", async () => {
    const { path } = await createPartnerLink(db, owner, eventId);
    await acceptPartnerLink(db, owner, eventId, secretOf(path));
    await acceptPartnerLink(db, partner, eventId, secretOf(path));
    expect((await listPeople(db, partner, eventId)).map((p) => [p.name, p.role, p.you])).toEqual([["Binuri", "owner", false], ["Sameera", "partner", true]]);
  });
});

describe("a partner", () => {
  test("sees the invitation in their list and manages the owner's guests", async () => {
    await letIn(partner);
    expect(await listInvitations(db, partner)).toMatchObject([{ id: eventId, role: "partner" }]);
    expect(await listInvitations(db, owner)).toMatchObject([{ id: eventId, role: "owner" }]);
    const access = await accessInvitation(db, partner, eventId);
    const guest = await createPartyFor(db, KEY, access.clientId, { displayName: "Silva family", invitedAs: "group", groupSize: 4, locale: "en", eventId });
    expect(await accessParty(db, partner, guest.id)).toEqual(access);
    expect(await listParties(db, KEY, await ensureClient(db, owner), eventId)).toHaveLength(1);
  });

  test("can't delete the invitation, let others in or remove people, but can leave", async () => {
    await letIn(partner);
    await expect(ownInvitation(db, partner, eventId)).rejects.toThrow("Only the person who made");
    await expect(createPartnerLink(db, partner, eventId)).rejects.toThrow("Only the person who made");
    await expect(removePartner(db, partner, eventId, stranger)).rejects.toThrow("Only the person who made");
    await removePartner(db, partner, eventId, partner);
    await expect(accessInvitation(db, partner, eventId)).rejects.toThrow("not found");
    expect(await listInvitations(db, partner)).toEqual([]);
  });

  test("loses access when removed, along with any open link", async () => {
    await letIn(partner);
    const { path } = await createPartnerLink(db, owner, eventId);
    await removePartner(db, owner, eventId, partner);
    await expect(acceptPartnerLink(db, partner, eventId, secretOf(path))).rejects.toThrow("expired");
    await expect(accessInvitation(db, partner, eventId)).rejects.toThrow("not found");
  });
});

test("a stranger reaches neither the invitation nor its guests", async () => {
  const guest = await createPartyFor(db, KEY, await ensureClient(db, owner), { displayName: "Kasun", invitedAs: "single", locale: "en", eventId });
  await expect(accessInvitation(db, stranger, eventId)).rejects.toThrow("not found");
  await expect(accessParty(db, stranger, guest.id)).rejects.toThrow("not found");
  await expect(listPeople(db, stranger, eventId)).rejects.toThrow("not found");
  expect(await listInvitations(db, stranger)).toEqual([]);
});

test("saving over a card someone else changed is refused until the new version is read", async () => {
  await letIn(partner);
  const mine = await accessInvitation(db, owner, eventId);
  const theirs = await accessInvitation(db, partner, eventId);
  const { card, rev } = await getInvitation(db, mine, eventId);
  const saved = await saveInvitation(db, theirs, eventId, { ...card, city: "Kandy" }, rev);
  await expect(saveInvitation(db, mine, eventId, { ...card, city: "Galle" }, rev)).rejects.toThrow("changed this card");
  expect((await getInvitation(db, mine, eventId)).card.city).toBe("Kandy");
  expect((await saveInvitation(db, mine, eventId, { ...card, city: "Galle" }, saved.rev)).card.city).toBe("Galle");
});

test("deleting a shared invitation removes the partner's access with it", async () => {
  await letIn(partner);
  await deleteInvitation(db, (await ownInvitation(db, owner, eventId)).clientId, eventId);
  expect(await listInvitations(db, partner)).toEqual([]);
});
