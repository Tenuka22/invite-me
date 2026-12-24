import { and, eq, gt, isNull, ne, or } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { user } from "@invite-me/db/schema/auth";
import { client, event, eventAdmin, party } from "@invite-me/db/schema/invites";

import { type Card, cardSchema, DEFAULT_CARD } from "./card";
import { InviteError, type Side } from "./party";
import { type Role, toSide } from "./store";
import { hashSecret, randomToken } from "./token";

/** What a user may touch: the account the invitation is stored under, whether they own it, and whose side they are on. */
export type Access = { clientId: string; role: Role; side: Side | null };

const LINK_DAYS = 7;

const other = (side: Side | null): Side | null => (side === null ? null : side === 1 ? 2 : 1);

async function findAccess(db: Database, userId: string, eventId: string): Promise<Access | null> {
  const [row] = await db
    .select({ clientId: event.clientId, ownerId: client.userId, partner: eventAdmin.id, ownerSide: event.ownerSide, side: eventAdmin.side })
    .from(event)
    .innerJoin(client, eq(client.id, event.clientId))
    .leftJoin(eventAdmin, and(eq(eventAdmin.eventId, event.id), eq(eventAdmin.userId, userId)))
    .where(eq(event.id, eventId))
    .limit(1);
  if (row?.ownerId === userId) return { clientId: row.clientId, role: "owner", side: toSide(row.ownerSide) };
  return row?.partner ? { clientId: row.clientId, role: "partner", side: toSide(row.side) } : null;
}

/** Throws NOT_FOUND for an invitation this user does not manage, the same as for one that does not exist. */
export async function accessInvitation(db: Database, userId: string, eventId: string): Promise<Access> {
  const access = await findAccess(db, userId, eventId);
  if (!access) throw new InviteError("NOT_FOUND", "Invitation not found");
  return access;
}

export async function ownInvitation(db: Database, userId: string, eventId: string): Promise<Access> {
  const access = await accessInvitation(db, userId, eventId);
  if (access.role !== "owner") throw new InviteError("NOT_ALLOWED", "Only the person who made this invitation can do that.");
  return access;
}

/** Access to one guest, through the invitation they belong to. */
export async function accessParty(db: Database, userId: string, partyId: string): Promise<Access> {
  const [row] = await db
    .select({ eventId: party.eventId, clientId: party.clientId, ownerId: client.userId })
    .from(party)
    .innerJoin(client, eq(client.id, party.clientId))
    .where(eq(party.id, partyId))
    .limit(1);
  const access = row?.eventId ? await findAccess(db, userId, row.eventId) : null;
  // Guests from before invitations were separate belong to no event, only to their host.
  if (!access && row?.ownerId === userId) return { clientId: row.clientId, role: "owner", side: null };
  if (!access) throw new InviteError("NOT_FOUND", "Party not found");
  return access;
}

/** A link that lets one person in, once, within a week. Making a new one turns the last one off. */
export async function createPartnerLink(db: Database, userId: string, eventId: string, now = Date.now()): Promise<{ path: string; expiresAt: number }> {
  await ownInvitation(db, userId, eventId);
  const secret = randomToken();
  const expiresAt = now + LINK_DAYS * 86_400_000;
  await db
    .update(event)
    .set({ partnerInvite: await hashSecret(secret), partnerInviteExpiresAt: new Date(expiresAt) })
    .where(eq(event.id, eventId));
  return { path: `/join/${eventId}.${secret}`, expiresAt };
}

async function openLink(eventId: string, secret: string, now: number) {
  return and(eq(event.id, eventId), eq(event.partnerInvite, await hashSecret(secret)), gt(event.partnerInviteExpiresAt, new Date(now)));
}

export type PartnerOffer = { state: "open"; names: [string, string]; from: string } | { state: "member" } | { state: "closed" };

/** What a partner link offers, before anyone accepts it. */
export async function readPartnerLink(db: Database, userId: string, eventId: string, secret: string, now = Date.now()): Promise<PartnerOffer> {
  if (await findAccess(db, userId, eventId)) return { state: "member" };
  const [row] = await db
    .select({ card: event.card, name: user.name, email: user.email })
    .from(event)
    .innerJoin(client, eq(client.id, event.clientId))
    .innerJoin(user, eq(user.id, client.userId))
    .where(await openLink(eventId, secret, now))
    .limit(1);
  if (!row) return { state: "closed" };
  const card: Card = row.card ? cardSchema.parse(JSON.parse(row.card)) : DEFAULT_CARD;
  return { state: "open", names: [card.name1, card.name2], from: row.name || row.email };
}

export async function acceptPartnerLink(db: Database, userId: string, eventId: string, secret: string, now = Date.now()): Promise<void> {
  if (await findAccess(db, userId, eventId)) return;
  // Clearing the link and reading it are one statement, so two people can't both use it.
  const used = await db
    .update(event)
    .set({ partnerInvite: null, partnerInviteExpiresAt: null })
    .where(await openLink(eventId, secret, now))
    .returning({ ownerSide: event.ownerSide });
  if (used.length === 0) throw new InviteError("NOT_FOUND", "This link has expired or was already used. Ask for a new one.");
  await db.insert(eventAdmin).values({ id: randomToken(), eventId, userId, side: other(toSide(used[0]?.ownerSide ?? null)) }).onConflictDoNothing();
}

export type Person = { userId: string; name: string; email: string; role: Role; side: Side | null; you: boolean };

/** Everyone who manages an invitation, its owner first. */
export async function listPeople(db: Database, userId: string, eventId: string): Promise<Person[]> {
  await accessInvitation(db, userId, eventId);
  const person = { userId: user.id, name: user.name, email: user.email };
  const [owner, partners] = await Promise.all([
    db.select({ ...person, side: event.ownerSide }).from(event).innerJoin(client, eq(client.id, event.clientId)).innerJoin(user, eq(user.id, client.userId)).where(eq(event.id, eventId)),
    db.select({ ...person, side: eventAdmin.side }).from(eventAdmin).innerJoin(user, eq(user.id, eventAdmin.userId)).where(eq(eventAdmin.eventId, eventId)).orderBy(eventAdmin.grantedAt),
  ]);
  return [...owner.map((p) => ({ ...p, role: "owner" as const })), ...partners.map((p) => ({ ...p, role: "partner" as const }))].map((p) => ({ ...p, side: toSide(p.side), you: p.userId === userId }));
}

/** The owner can remove a partner; a partner can only leave. Any open link is turned off with them. */
export async function removePartner(db: Database, userId: string, eventId: string, partnerId: string): Promise<void> {
  await (partnerId === userId ? accessInvitation : ownInvitation)(db, userId, eventId);
  const removed = await db
    .delete(eventAdmin)
    .where(and(eq(eventAdmin.eventId, eventId), eq(eventAdmin.userId, partnerId)))
    .returning({ id: eventAdmin.id });
  if (removed.length === 0) throw new InviteError("NOT_FOUND", "They don't manage this invitation.");
  await db.update(event).set({ partnerInvite: null, partnerInviteExpiresAt: null }).where(eq(event.id, eventId));
}

/**
 * Says which of the couple someone is. The guests they already added follow them, and when two people manage the
 * invitation the other one takes the other side if they haven't picked.
 */
export async function chooseSide(db: Database, userId: string, eventId: string, side: Side): Promise<void> {
  const { role } = await accessInvitation(db, userId, eventId);
  const theirs = role === "owner" ? or(eq(party.invitedBy, userId), isNull(party.invitedBy)) : eq(party.invitedBy, userId);
  if (role === "owner") await db.update(event).set({ ownerSide: side }).where(eq(event.id, eventId));
  else await db.update(eventAdmin).set({ side }).where(and(eq(eventAdmin.eventId, eventId), eq(eventAdmin.userId, userId)));
  await db.update(party).set({ side }).where(and(eq(party.eventId, eventId), theirs, or(isNull(party.side), ne(party.side, side))));

  const people = await listPeople(db, userId, eventId);
  const rest = people.filter((p) => !p.you);
  const second = rest[0];
  if (rest.length !== 1 || !second || second.side !== null) return;
  await chooseSide(db, second.userId, eventId, other(side)!);
}
