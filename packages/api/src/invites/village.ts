import { and, eq, sql } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { event, party } from "@invite-me/db/schema/invites";

import { cardSchema, occasionOf } from "./card";
import { InviteError, type Side } from "./party";

/**
 * A soft limit on seats: 150 for each side of the couple, so 300 for a wedding. A host who reaches it is asked
 * whether they are feeding a whole village, and may raise it, 50 seats at a time, as often as they like.
 */
export const MORE_SEATS = 50;

/** Where a wedding is full. `side` is null when the whole wedding is, not one side of it. */
export type Village = { side: Side | null; limit: number };

export class VillageFull extends InviteError {
  constructor(readonly village: Village) {
    const who = village.side === null ? "This guest list" : village.side === 1 ? "The bride's side" : "The groom's side";
    super("VILLAGE_FULL", `${who} is full at ${village.limit} seats.`);
  }
}

type Seats = { side: Side | null; seats: number };

async function limitsOf(db: Database, eventId: string) {
  const [row] = await db.select({ bride: event.brideLimit, groom: event.groomLimit, card: event.card }).from(event).where(eq(event.id, eventId)).limit(1);
  return row;
}

/**
 * Throws `VillageFull` when putting `adding` on the list would take a side, or the wedding, past its limit.
 * `replacing` is a guest these seats take the place of. A change that adds nobody is always let through, so a
 * list already over its limit can still be edited.
 */
export async function assertRoom(db: Database, eventId: string, adding: readonly Seats[], replacing?: string): Promise<void> {
  const [limits, rows] = await Promise.all([
    limitsOf(db, eventId),
    db.select({ id: party.id, side: party.side, seats: party.seats }).from(party).where(and(eq(party.eventId, eventId), eq(party.revoked, false))),
  ]);
  if (!limits) return;
  const after = [...rows.filter((row) => row.id !== replacing), ...adding];
  // Only a wedding has two sides to feed; a birthday has one list.
  const birthday = limits.card !== null && occasionOf(cardSchema.parse(JSON.parse(limits.card))) === "birthday";
  const whole = { side: null, limit: limits.bride + limits.groom };
  const places: readonly Village[] = birthday ? [whole] : [{ side: 1, limit: limits.bride }, { side: 2, limit: limits.groom }, whole];
  for (const { side, limit } of places) {
    const count = (list: readonly { side: number | null; seats: number }[]) => list.reduce((sum, g) => (side === null || g.side === side ? sum + g.seats : sum), 0);
    const next = count(after);
    if (next > limit && next > count(rows)) throw new VillageFull({ side, limit });
  }
}

/** 50 more seats for one side; for the wedding as a whole, 25 more for each. */
export async function raiseLimit(db: Database, eventId: string, side: Side | null): Promise<void> {
  const each = side === null ? MORE_SEATS / 2 : MORE_SEATS;
  await db
    .update(event)
    .set({
      ...(side === 2 ? {} : { brideLimit: sql`${event.brideLimit} + ${each}` }),
      ...(side === 1 ? {} : { groomLimit: sql`${event.groomLimit} + ${each}` }),
    })
    .where(eq(event.id, eventId));
}
