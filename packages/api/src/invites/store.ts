import { and, count, desc, eq, gte, inArray, isNotNull, ne, or, sql } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { client, event, eventAdmin, party as partyTable } from "@invite-me/db/schema/invites";

import { type Card, DEFAULT_CARD, cardSchema, defaultCard, occasionOf } from "./card";
import {
  AGE_GROUPS,
  type AgeGroup,
  type CreatePartyInput,
  GENDERS,
  type Gender,
  InviteError,
  type InvitedAs,
  type Member,
  type Party,
  type PartyDetails,
  type PartyStatus,
  RELATIONS,
  type Relation,
  type RsvpStatus,
  type Side,
  createParty,
  markShared,
  partyDetails,
  setRsvp,
  statusOf,
} from "./party";
import { type TablePlace, parseHall, placeOf } from "./hall";
import { getHall } from "./tables";
import type { Access } from "./partners";
import { deriveLinkSecret, randomToken, timingSafeEqual } from "./token";

type PartyRow = typeof partyTable.$inferSelect;

export type PartyView = Party & {
  status: PartyStatus;
  /** Path the QR and share link point to. Rebuilt from the key on every read. */
  guestPath: string;
  createdAt: number;
};

/** Fields a guest may see. No link, no host bookkeeping. */
export type GuestParty = Pick<
  Party,
  "displayName" | "invitedAs" | "ageGroup" | "seats" | "seatLabel" | "rules" | "locale" | "rsvp" | "confirmedSeats"
> & {
  /** Where their table stands, once the host has set it out. */
  table: TablePlace | null;
};

/** `closed` covers wrong secret, unknown party, and revoked alike, so nothing leaks. */
export type GuestResult = { state: "open"; party: GuestParty; card: Card } | { state: "closed" };

const CLOSED: GuestResult = { state: "closed" };

export function toSide(value: number | null): Side | null {
  return value === 1 || value === 2 ? value : null;
}

function toDomain(row: PartyRow): Party {
  return {
    id: row.id,
    eventId: row.eventId,
    displayName: row.displayName,
    invitedAs: row.invitedAs as InvitedAs,
    ageGroup: AGE_GROUPS.includes(row.ageGroup as AgeGroup) ? (row.ageGroup as AgeGroup) : null,
    gender: GENDERS.includes(row.gender as Gender) ? (row.gender as Gender) : null,
    seats: row.seats,
    seatLabel: row.seatLabel,
    rules: row.rules,
    invitedBy: row.invitedBy,
    side: toSide(row.side),
    relation: RELATIONS.includes(row.relation as Relation) ? (row.relation as Relation) : null,
    married: row.married,
    members: row.members ? (JSON.parse(row.members) as Member[]) : [],
    offline: row.offline,
    locale: row.locale,
    shared: row.shared,
    opens: row.opens,
    firstOpenedAt: row.firstOpenedAt?.getTime() ?? null,
    lastOpenedAt: row.lastOpenedAt?.getTime() ?? null,
    rsvp: row.rsvp as RsvpStatus,
    rsvpBy: row.rsvpBy === "guest" || row.rsvpBy === "host" ? row.rsvpBy : null,
    confirmedSeats: row.confirmedSeats,
    revoked: row.revoked,
  };
}

async function toView(key: string, clientId: string, row: PartyRow): Promise<PartyView> {
  const p = toDomain(row);
  const secret = await deriveLinkSecret(key, clientId, p.id);
  return {
    ...p,
    status: statusOf(p),
    guestPath: `/i/${clientId}/${p.id}.${secret}`,
    createdAt: row.createdAt.getTime(),
  };
}

function toGuest(p: Party, table: TablePlace | null): GuestParty {
  return {
    displayName: p.displayName,
    invitedAs: p.invitedAs,
    ageGroup: p.ageGroup,
    seats: p.seats,
    seatLabel: p.seatLabel,
    rules: p.rules,
    locale: p.locale,
    rsvp: p.rsvp,
    confirmedSeats: p.confirmedSeats,
    table,
  };
}

/** user id -> client id. A host's client row never changes once created, so each isolate asks D1 once per user. */
const clientIds = new Map<string, string>();

/** Returns the host's client id, creating the row on first use. Unique on user_id. */
export async function ensureClient(db: Database, userId: string): Promise<string> {
  const known = clientIds.get(userId);
  if (known) return known;
  const id = await lookupOrCreateClient(db, userId);
  clientIds.set(userId, id);
  return id;
}

async function lookupOrCreateClient(db: Database, userId: string): Promise<string> {
  const existing = await db.select({ id: client.id }).from(client).where(eq(client.userId, userId)).limit(1);
  if (existing[0]) return existing[0].id;
  const id = randomToken();
  await db.insert(client).values({ id, userId }).onConflictDoNothing();
  const created = await db.select({ id: client.id }).from(client).where(eq(client.userId, userId)).limit(1);
  if (!created[0]) throw new InviteError("NOT_FOUND", "Host account could not be initialised");
  return created[0].id;
}

async function loadParty(db: Database, clientId: string, partyId: string): Promise<PartyRow> {
  const rows = await db
    .select()
    .from(partyTable)
    .where(and(eq(partyTable.id, partyId), eq(partyTable.clientId, clientId)))
    .limit(1);
  if (!rows[0]) throw new InviteError("NOT_FOUND", "Party not found");
  return rows[0];
}

/** `owner` made the invitation. A `partner` was let in by the owner and can do everything but delete it. */
export type Role = "owner" | "partner";

export type InvitationView = {
  id: string;
  card: Card;
  createdAt: number;
  role: Role;
  /** Send it back when saving, so a card someone else changed meanwhile is not overwritten. */
  rev: number;
};

function cardOf(row: typeof event.$inferSelect): Card {
  const raw = row.card ? cardSchema.parse(JSON.parse(row.card)) : DEFAULT_CARD;
  return { ...raw, preset: row.preset as Card["preset"] };
}

function toInvitation(row: typeof event.$inferSelect, role: Role): InvitationView {
  return { id: row.id, card: cardOf(row), createdAt: row.createdAt.getTime(), role, rev: row.rev };
}

async function loadEvent(db: Database, clientId: string, eventId: string): Promise<typeof event.$inferSelect> {
  const rows = await db
    .select()
    .from(event)
    .where(and(eq(event.id, eventId), eq(event.clientId, clientId)))
    .limit(1);
  if (!rows[0]) throw new InviteError("NOT_FOUND", "Invitation not found");
  return rows[0];
}

/** An invitation in a list, with how many guests it has and how many have answered. Links turned off are left out. */
export type ListedInvitation = InvitationView & { guests: { total: number; replied: number } };

/** Every invitation a user manages, their own and those a partner shared, newest first. */
export async function listInvitations(db: Database, userId: string): Promise<ListedInvitation[]> {
  const rows = await db
    .select({ event, ownerId: client.userId })
    .from(event)
    .innerJoin(client, eq(client.id, event.clientId))
    .leftJoin(eventAdmin, and(eq(eventAdmin.eventId, event.id), eq(eventAdmin.userId, userId)))
    .where(or(eq(client.userId, userId), isNotNull(eventAdmin.id)))
    .orderBy(desc(event.createdAt));
  if (rows.length === 0) return [];
  // One grouped count, so a list of invitations doesn't ask for every guest list.
  const counts = await db
    .select({ eventId: partyTable.eventId, total: count(), replied: sql<number>`sum(${ne(partyTable.rsvp, "pending")})` })
    .from(partyTable)
    .where(and(inArray(partyTable.clientId, [...new Set(rows.map((row) => row.event.clientId))]), eq(partyTable.revoked, false)))
    .groupBy(partyTable.eventId);
  const byEvent = new Map(counts.map((c) => [c.eventId, { total: c.total, replied: c.replied }]));
  return rows.map((row) => ({
    ...toInvitation(row.event, row.ownerId === userId ? "owner" : "partner"),
    guests: byEvent.get(row.event.id) ?? { total: 0, replied: 0 },
  }));
}

export async function getInvitation(db: Database, { clientId, role }: Access, eventId: string): Promise<InvitationView> {
  return toInvitation(await loadEvent(db, clientId, eventId), role);
}

/** A Saturday about six months away: somewhere to start that is never in the past. */
function startingDate(now = new Date()): string {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 6, now.getUTCDate()));
  day.setUTCDate(day.getUTCDate() + ((6 - day.getUTCDay() + 7) % 7));
  return day.toISOString().slice(0, 10);
}

/** Starts a new invitation from a template's sample content, in the look the host picked while browsing. */
export async function createInvitation(
  db: Database,
  clientId: string,
  preset: Card["preset"],
  look: Card["look"],
): Promise<InvitationView> {
  const card: Card = { ...defaultCard(preset), date: startingDate(), look };
  const id = randomToken();
  const [row] = await db
    .insert(event)
    .values({ id, clientId, eventType: occasionOf({ preset }), preset, card: JSON.stringify(card) })
    .returning();
  if (!row) throw new InviteError("NOT_FOUND", "Invitation not found");
  return toInvitation(row, "owner");
}

/** Saves the card. With `rev`, only if nobody saved since that version was read. */
export async function saveInvitation(
  db: Database,
  { clientId, role }: Access,
  eventId: string,
  card: Card,
  rev?: number,
): Promise<InvitationView> {
  const [row] = await db
    .update(event)
    .set({ card: JSON.stringify(card), preset: card.preset, eventType: occasionOf(card), rev: sql`${event.rev} + 1` })
    .where(and(eq(event.id, eventId), eq(event.clientId, clientId), rev === undefined ? undefined : eq(event.rev, rev)))
    .returning();
  if (row) return toInvitation(row, role);
  await loadEvent(db, clientId, eventId);
  throw new InviteError("CONFLICT", "Someone else changed this card while you were editing.");
}

/** Deletes the invitation, its guests and its partners' access. */
export async function deleteInvitation(db: Database, clientId: string, eventId: string): Promise<void> {
  await loadEvent(db, clientId, eventId);
  const [, , removed] = await db.batch([
    db.delete(eventAdmin).where(eq(eventAdmin.eventId, eventId)),
    db.delete(partyTable).where(and(eq(partyTable.eventId, eventId), eq(partyTable.clientId, clientId))),
    db.delete(event).where(and(eq(event.id, eventId), eq(event.clientId, clientId))).returning({ id: event.id }),
  ]);
  if (removed.length === 0) throw new InviteError("NOT_FOUND", "Invitation not found");
}

/** The card a guest sees: their invitation's, or for guests from before invitations were separate, the host's first. */
async function cardForParty(db: Database, clientId: string, party: Party, joined: typeof event.$inferSelect | null): Promise<Card> {
  if (joined) return cardOf(joined);
  if (party.eventId) return cardOf(await loadEvent(db, clientId, party.eventId));
  const first = await db.select().from(event).where(eq(event.clientId, clientId)).orderBy(event.createdAt).limit(1);
  return first[0] ? cardOf(first[0]) : DEFAULT_CARD;
}

/** D1 takes at most 100 bound values per statement, and one guest uses up to 23. */
const ROWS_PER_INSERT = 4;

const storeMembers = (members: readonly Member[]) => (members.length > 0 ? JSON.stringify(members) : null);

/** Adds guests to one invitation: all of them, or none when any is invalid. */
export async function createPartiesFor(
  db: Database,
  key: string,
  clientId: string,
  eventId: string,
  inputs: readonly Omit<CreatePartyInput, "id" | "eventId">[],
): Promise<PartyView[]> {
  await loadEvent(db, clientId, eventId);
  const rows = inputs.map((input) => toRow(clientId, createParty({ ...input, eventId, id: randomToken() })));
  const inserts = [];
  for (let i = 0; i < rows.length; i += ROWS_PER_INSERT) {
    inserts.push(db.insert(partyTable).values(rows.slice(i, i + ROWS_PER_INSERT)).returning());
  }
  const [first, ...rest] = inserts;
  if (!first) return [];
  const saved = (await db.batch([first, ...rest])).flat();
  return Promise.all(saved.map((row) => toView(key, clientId, row)));
}

export async function createPartyFor(
  db: Database,
  key: string,
  clientId: string,
  { eventId, ...input }: Omit<CreatePartyInput, "id">,
): Promise<PartyView> {
  const [saved] = await createPartiesFor(db, key, clientId, eventId, [input]);
  if (!saved) throw new InviteError("NOT_FOUND", "Party not found");
  return saved;
}

function toRow(clientId: string, domain: Party): typeof partyTable.$inferInsert {
  return {
    id: domain.id,
    eventId: domain.eventId,
    clientId,
    displayName: domain.displayName,
    invitedAs: domain.invitedAs,
    ageGroup: domain.ageGroup,
    gender: domain.gender,
    seats: domain.seats,
    seatLabel: domain.seatLabel,
    rules: domain.rules,
    invitedBy: domain.invitedBy,
    side: domain.side,
    relation: domain.relation,
    married: domain.married,
    members: storeMembers(domain.members),
    offline: domain.offline,
    locale: domain.locale,
  };
}

/** One guest of this host, by id. */
export async function getParty(db: Database, clientId: string, partyId: string): Promise<Party> {
  return toDomain(await loadParty(db, clientId, partyId));
}

export async function listParties(
  db: Database,
  key: string,
  clientId: string,
  eventId: string,
): Promise<PartyView[]> {
  const rows = await db
    .select()
    .from(partyTable)
    .where(and(eq(partyTable.clientId, clientId), eq(partyTable.eventId, eventId)))
    .orderBy(partyTable.createdAt);
  return Promise.all(rows.map((row) => toView(key, clientId, row)));
}

/** Writes only the given columns, so a reply that arrives at the same moment is never overwritten. */
async function updateParty(
  db: Database,
  key: string,
  clientId: string,
  partyId: string,
  set: Parameters<ReturnType<typeof db.update<typeof partyTable>>["set"]>[0],
): Promise<PartyView> {
  const [saved] = await db
    .update(partyTable)
    .set(set)
    .where(and(eq(partyTable.id, partyId), eq(partyTable.clientId, clientId)))
    .returning();
  if (!saved) throw new InviteError("NOT_FOUND", "Party not found");
  return toView(key, clientId, saved);
}

/** Changes who is invited. Their link and reply stay; a reply for more people than the new seats is lowered to fit. */
export function editParty(db: Database, key: string, clientId: string, partyId: string, { side, locale, ...input }: PartyDetails & { side?: Side | null; locale?: string }): Promise<PartyView> {
  const details = partyDetails(input);
  return updateParty(db, key, clientId, partyId, {
    ...details,
    members: storeMembers(details.members),
    ...(locale === undefined ? {} : { locale }),
    ...(side === undefined ? {} : { side }),
    confirmedSeats: sql`min(${partyTable.confirmedSeats}, ${details.seats})`,
  });
}

/** The host records an answer a guest gave in person or by phone, or takes it back with `pending`. */
export async function recordReply(db: Database, key: string, clientId: string, partyId: string, status: RsvpStatus, headCount?: number): Promise<PartyView> {
  if (status === "pending") return updateParty(db, key, clientId, partyId, { rsvp: "pending", rsvpBy: null, confirmedSeats: 0 });
  const { rsvp, rsvpBy, confirmedSeats } = setRsvp(toDomain(await loadParty(db, clientId, partyId)), status, headCount, "host");
  return updateParty(db, key, clientId, partyId, { rsvp, rsvpBy, confirmedSeats });
}

/** Removes a guest and their reply. Their link stops working. */
export async function deleteParty(db: Database, clientId: string, partyId: string): Promise<void> {
  const removed = await db
    .delete(partyTable)
    .where(and(eq(partyTable.id, partyId), eq(partyTable.clientId, clientId)))
    .returning({ id: partyTable.id });
  if (removed.length === 0) throw new InviteError("NOT_FOUND", "Party not found");
}

export async function markPartyShared(
  db: Database,
  key: string,
  clientId: string,
  partyId: string,
): Promise<PartyView> {
  const next = markShared(toDomain(await loadParty(db, clientId, partyId)));
  return updateParty(db, key, clientId, partyId, { shared: next.shared });
}

/** Turns a guest's link off, or the same link back on. */
export function setPartyRevoked(db: Database, key: string, clientId: string, partyId: string, revoked: boolean): Promise<PartyView> {
  return updateParty(db, key, clientId, partyId, { revoked });
}

/**
 * Guest-side authorization. Recomputes the link secret and compares in constant
 * time; returns the party only when the secret matches and it is not revoked.
 */
async function authorizeGuest(
  db: Database,
  key: string,
  clientId: string,
  partyId: string,
  secret: string,
): Promise<GuestRow | null> {
  const expected = await deriveLinkSecret(key, clientId, partyId);
  if (!timingSafeEqual(expected, secret)) return null;
  // One round trip: the party and its invitation come back together (the card is needed right after).
  const rows = await db
    .select({ party: partyTable, event })
    .from(partyTable)
    .leftJoin(event, and(eq(event.id, partyTable.eventId), eq(event.clientId, partyTable.clientId)))
    .where(and(eq(partyTable.id, partyId), eq(partyTable.clientId, clientId)))
    .limit(1);
  if (!rows[0]) return null;
  const party = toDomain(rows[0].party);
  return party.revoked ? null : { party, event: rows[0].event };
}

type GuestRow = { party: Party; event: typeof event.$inferSelect | null };

/** The saved hall comes along with the guest. Only a table known from guests' labels alone takes another look, to lay the hall out as the host sees it. */
async function placeFor(db: Database, clientId: string, { id, tables }: typeof event.$inferSelect, seatLabel: string): Promise<TablePlace | null> {
  return placeOf(parseHall(tables), seatLabel) ?? placeOf(await getHall(db, clientId, id), seatLabel);
}

async function openResult(
  db: Database,
  clientId: string,
  party: Party,
  joined: typeof event.$inferSelect | null,
): Promise<GuestResult> {
  const table = party.seatLabel && joined ? await placeFor(db, clientId, joined, party.seatLabel) : null;
  return { state: "open", party: toGuest(party, table), card: await cardForParty(db, clientId, party, joined) };
}

export async function resolveGuest(
  db: Database,
  key: string,
  clientId: string,
  partyId: string,
  secret: string,
): Promise<GuestResult> {
  const found = await authorizeGuest(db, key, clientId, partyId, secret);
  return found ? openResult(db, clientId, found.party, found.event) : CLOSED;
}

/**
 * Call after the guest's card has rendered. Counts one open. Writes only the open columns, in one
 * statement, so a reply that lands meanwhile is kept; and never to a revoked party.
 */
export async function openGuest(
  db: Database,
  key: string,
  clientId: string,
  partyId: string,
  secret: string,
  now: number = Date.now(),
): Promise<GuestResult> {
  const found = await authorizeGuest(db, key, clientId, partyId, secret);
  if (!found) return CLOSED;
  const at = new Date(now);
  const [row] = await db
    .update(partyTable)
    .set({
      opens: sql`${partyTable.opens} + 1`,
      firstOpenedAt: sql`coalesce(${partyTable.firstOpenedAt}, ${at.getTime()})`,
      lastOpenedAt: at,
    })
    .where(and(eq(partyTable.id, partyId), eq(partyTable.clientId, clientId), eq(partyTable.revoked, false)))
    .returning();
  return row ? openResult(db, clientId, toDomain(row), found.event) : CLOSED;
}

/**
 * Throws InviteError for invalid head-counts; the router maps it to a client error. Writes only the
 * reply columns, and only while the party is not revoked and the seats still cover the head-count.
 */
export async function respondGuest(
  db: Database,
  key: string,
  clientId: string,
  partyId: string,
  secret: string,
  status: Exclude<RsvpStatus, "pending">,
  headCount?: number,
): Promise<GuestResult> {
  const found = await authorizeGuest(db, key, clientId, partyId, secret);
  if (!found) return CLOSED;
  const next = setRsvp(found.party, status, headCount);
  const [row] = await db
    .update(partyTable)
    .set({ rsvp: next.rsvp, rsvpBy: next.rsvpBy, confirmedSeats: next.confirmedSeats })
    .where(
      and(eq(partyTable.id, partyId), eq(partyTable.clientId, clientId), eq(partyTable.revoked, false), gte(partyTable.seats, next.confirmedSeats)),
    )
    .returning();
  if (row) return openResult(db, clientId, toDomain(row), found.event);
  // Nothing was written: the link was revoked or the guest removed (closed), or the seats were lowered meanwhile.
  const latest = await authorizeGuest(db, key, clientId, partyId, secret);
  if (!latest) return CLOSED;
  throw new InviteError("SEATS_EXCEEDED", `Only ${latest.party.seats} seat(s) were reserved for you`);
}
