import { count, desc, eq, ne, sql } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { session, user } from "@invite-me/db/schema/auth";
import { client, event, eventAdmin, party } from "@invite-me/db/schema/invites";

import { ACCOUNT_TYPES } from "./account";
import { type Card, cardSchema, DEFAULT_CARD } from "./card";

/** Everyone and every wedding, for the one person who runs the site. No guest's name or link is ever in it. */
export async function adminOverview(db: Database) {
  const [users, events, parties, partners] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }).from(user).orderBy(desc(user.createdAt)),
    db
      .select({ id: event.id, card: event.card, preset: event.preset, createdAt: event.createdAt, ownerId: client.userId, ownerName: user.name, ownerEmail: user.email })
      .from(event)
      .innerJoin(client, eq(client.id, event.clientId))
      .innerJoin(user, eq(user.id, client.userId))
      .orderBy(desc(event.createdAt)),
    db
      .select({
        eventId: party.eventId,
        families: count(),
        replied: sql<number>`sum(${ne(party.rsvp, "pending")})`,
        seats: sql<number>`sum(${party.seats})`,
        coming: sql<number>`sum(${party.confirmedSeats})`,
      })
      .from(party)
      .groupBy(party.eventId),
    db.select({ eventId: eventAdmin.eventId, userId: eventAdmin.userId }).from(eventAdmin),
  ]);
  const guests = new Map(parties.map((row) => [row.eventId, row]));
  const helpers = Map.groupBy(partners, (row) => row.eventId);
  const weddings = events.map((row) => {
    const card: Card = row.card ? cardSchema.parse(JSON.parse(row.card)) : DEFAULT_CARD;
    const { families = 0, replied = 0, seats = 0, coming = 0 } = guests.get(row.id) ?? {};
    return {
      id: row.id,
      names: [card.name1, card.name2] as const,
      date: card.date,
      preset: card.preset,
      createdAt: row.createdAt.getTime(),
      ownerId: row.ownerId,
      owner: row.ownerName || row.ownerEmail,
      partnerIds: (helpers.get(row.id) ?? []).map((p) => p.userId),
      families,
      replied,
      seats,
      coming,
    };
  });
  return {
    users: users.map(({ role, createdAt, ...rest }) => ({ ...rest, type: ACCOUNT_TYPES.find((type) => type === role) ?? null, createdAt: createdAt.getTime() })),
    weddings,
  };
}

/** Ends every session someone has, on all their devices. Theirs comes back the next time they sign in. */
export async function signOutEverywhere(db: Database, userId: string): Promise<number> {
  const ended = await db.delete(session).where(eq(session.userId, userId)).returning({ id: session.id });
  return ended.length;
}
