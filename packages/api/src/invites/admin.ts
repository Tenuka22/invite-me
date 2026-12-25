import { count, desc, eq, ne, sql } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { user } from "@invite-me/db/schema/auth";
import { client, event, party } from "@invite-me/db/schema/invites";

import { type Card, cardSchema, DEFAULT_CARD } from "./card";

const RECENT = 200;

/** Everyone and every wedding, for the one person who runs the site. Read only. */
export async function adminOverview(db: Database) {
  const [users, events, parties] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }).from(user).orderBy(desc(user.createdAt)),
    db
      .select({ id: event.id, card: event.card, createdAt: event.createdAt, ownerId: client.userId, ownerEmail: user.email })
      .from(event)
      .innerJoin(client, eq(client.id, event.clientId))
      .innerJoin(user, eq(user.id, client.userId))
      .orderBy(desc(event.createdAt)),
    db
      .select({ eventId: party.eventId, families: count(), replied: sql<number>`sum(${ne(party.rsvp, "pending")})` })
      .from(party)
      .groupBy(party.eventId),
  ]);
  const guests = new Map(parties.map((row) => [row.eventId, row]));
  const owned = new Map<string, number>();
  for (const row of events) owned.set(row.ownerId, (owned.get(row.ownerId) ?? 0) + 1);
  return {
    totals: {
      users: users.length,
      weddings: events.length,
      families: parties.reduce((sum, row) => sum + row.families, 0),
      replies: parties.reduce((sum, row) => sum + row.replied, 0),
    },
    users: users.slice(0, RECENT).map(({ id, role, createdAt, ...rest }) => ({ ...rest, id, type: role === "host" ? null : role, createdAt: createdAt.getTime(), weddings: owned.get(id) ?? 0 })),
    weddings: events.slice(0, RECENT).map((row) => {
      const card: Card = row.card ? cardSchema.parse(JSON.parse(row.card)) : DEFAULT_CARD;
      const counted = guests.get(row.id);
      return { id: row.id, names: [card.name1, card.name2] as const, date: card.date, owner: row.ownerEmail, families: counted?.families ?? 0, replied: counted?.replied ?? 0 };
    }),
  };
}
