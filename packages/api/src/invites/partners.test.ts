import { beforeEach, describe, expect, test } from "bun:test";

import type { Database } from "@invite-me/db";

import { DEFAULT_CARD } from "./card";
import { acceptPartnerLink, accessInvitation, accessParty, chooseSide, createPartnerLink, listPeople, ownInvitation, readPartnerLink, removePartner } from "./partners";
import { createInvitation, createPartyFor, deleteInvitation, ensureClient, getInvitation, listInvitations, listParties, saveInvitation } from "./store";
import { testDb } from "./test-db";

const KEY = "test-key-that-is-long-enough-for-hmac";
const DAY = 86_400_000;

let db: Database;
let owner: string;
let partner: string;
let stranger: string;
let eventId: string;
let addUser: (name: string) => string;

const secretOf = (path: string) => path.slice(path.indexOf(".") + 1);
async function letIn(userId: string) {
  const { path } = await createPartnerLink(db, owner, eventId);
  await acceptPartnerLink(db, userId, eventId, secretOf(path));
}

beforeEach(async () => {
  const fresh = testDb();
  db = fresh.db;
  addUser = fresh.addUser;
  [owner, partner, stranger] = [fresh.addUser("Binuri"), fresh.addUser("Sameera"), fresh.addUser("Stranger")] as [string, string, string];
  eventId = (await createInvitation(db, await ensureClient(db, owner), "beira-dusk", {})).id;
});

describe("a partner link", () => {
  test("shows what it is for, then lets one person in, once", async () => {
    const { path } = await createPartnerLink(db, owner, eventId);
    const secret = secretOf(path);
    expect(await readPartnerLink(db, partner, eventId, secret)).toEqual({ state: "open", card: expect.objectContaining({ name1: DEFAULT_CARD.name1, name2: DEFAULT_CARD.name2 }), from: "Binuri", place: 1 });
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

describe("places", () => {
  const places = async () => (await listPeople(db, owner, eventId)).map((p) => p.place);
  const join = async (userId: string, place: 1 | 2 | "other") => acceptPartnerLink(db, userId, eventId, secretOf((await createPartnerLink(db, owner, eventId, place)).path));

  test("hold one bride, one groom and three others, and no more", async () => {
    await join(partner, 1);
    await expect(createPartnerLink(db, owner, eventId, 1)).rejects.toThrow("bride's place is taken");
    await join(stranger, 2);
    await expect(createPartnerLink(db, owner, eventId, 2)).rejects.toThrow("groom's place is taken");
    for (const name of ["Amma", "Thaththa", "Nangi"]) await join(addUser(name), "other");
    expect(await places()).toEqual([null, 1, 2, "other", "other", "other"]);
    await expect(createPartnerLink(db, owner, eventId, "other")).rejects.toThrow("All three");
  });

  test("links for the bride, the groom and another are open at once, and each says what it is for", async () => {
    const links = await Promise.all(([1, 2, "other"] as const).map(async (place) => secretOf((await createPartnerLink(db, owner, eventId, place)).path)));
    expect(await Promise.all(links.map((secret) => readPartnerLink(db, null, eventId, secret)))).toMatchObject([{ place: 1 }, { place: 2 }, { place: "other" }]);
  });

  test("a second person who was let in on a side is one of the others", async () => {
    await chooseSide(db, owner, eventId, 1);
    await join(partner, 2);
    await chooseSide(db, partner, eventId, 1);
    expect(await places()).toEqual([1, "other"]);
  });

  test("someone who helps is not made the bride or groom when the owner picks a side", async () => {
    await join(partner, "other");
    await chooseSide(db, owner, eventId, 1);
    expect(await listPeople(db, owner, eventId)).toMatchObject([{ place: 1 }, { place: "other", side: null }]);
  });
});

describe("sides", () => {
  const sides = async (who: string) => (await listPeople(db, who, eventId)).map((p) => p.side);
  const add = async (who: string, displayName: string) => {
    const { clientId, side } = await accessInvitation(db, who, eventId);
    return createPartyFor(db, KEY, clientId, { displayName, invitedAs: "single", locale: "en", eventId, invitedBy: who, side });
  };
  const guests = async () => {
    const { clientId } = await accessInvitation(db, owner, eventId);
    return Object.fromEntries((await listParties(db, KEY, clientId, eventId)).map((p) => [p.displayName, p.side]));
  };

  test("picking one gives the other person the other, and each one's guests follow them", async () => {
    await letIn(partner);
    await add(owner, "Kasun");
    await add(partner, "Nimal");
    await chooseSide(db, partner, eventId, 1);
    expect(await sides(owner)).toEqual([2, 1]);
    expect(await guests()).toEqual({ Kasun: 2, Nimal: 1 });
    await add(partner, "Aunty Nirmala");
    expect((await guests())["Aunty Nirmala"]).toBe(1);
  });

  test("a partner who joins later stands across from the owner, and a choice already made is kept", async () => {
    await chooseSide(db, owner, eventId, 1);
    await letIn(partner);
    expect(await sides(owner)).toEqual([1, 2]);
    await chooseSide(db, owner, eventId, 2);
    expect(await sides(owner)).toEqual([2, 2]);
  });

  test("only someone who manages the invitation can pick", async () => {
    await expect(chooseSide(db, stranger, eventId, 1)).rejects.toThrow("not found");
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
