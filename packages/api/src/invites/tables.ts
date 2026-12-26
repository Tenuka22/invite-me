import { and, eq, inArray, isNotNull } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { event, party as partyTable } from "@invite-me/db/schema/invites";

import { type Hall, hallProblem, parseHall } from "./hall";
import { InviteError } from "./party";
import { labelKey, planTables } from "./seating";

const seatedOf = (clientId: string, eventId: string) => and(eq(partyTable.clientId, clientId), eq(partyTable.eventId, eventId));

/** D1 takes at most 100 bound values per statement; the rest of the statement needs a few. */
const IDS_PER_UPDATE = 90;

/** Sets the seat of these guests, and says how many there were. */
async function setSeats(db: Database, clientId: string, eventId: string, ids: readonly string[], seatLabel: string | null): Promise<number> {
  let count = 0;
  for (let i = 0; i < ids.length; i += IDS_PER_UPDATE) {
    const updated = await db
      .update(partyTable)
      .set({ seatLabel })
      .where(and(seatedOf(clientId, eventId), inArray(partyTable.id, ids.slice(i, i + IDS_PER_UPDATE))))
      .returning({ id: partyTable.id });
    count += updated.length;
  }
  return count;
}

async function savedHall(db: Database, clientId: string, eventId: string): Promise<Hall> {
  const rows = await db
    .select({ tables: event.tables })
    .from(event)
    .where(and(eq(event.clientId, clientId), eq(event.id, eventId)))
    .limit(1);
  if (!rows[0]) throw new InviteError("NOT_FOUND", "Invitation not found");
  return parseHall(rows[0].tables);
}

/** The hall as the host sees it: what they saved, plus any table only a guest's seat label names. */
export async function getHall(db: Database, clientId: string, eventId: string): Promise<Hall> {
  const [saved, guests] = await Promise.all([
    savedHall(db, clientId, eventId),
    db
      .select({ seatLabel: partyTable.seatLabel, seats: partyTable.seats })
      .from(partyTable)
      .where(and(seatedOf(clientId, eventId), isNotNull(partyTable.seatLabel))),
  ]);
  return { ...saved, tables: planTables(saved.tables, guests) };
}

/**
 * Saves the hall. A renamed table takes its guests along; a removed table leaves them unseated. Guests are moved
 * from the list as it was before, so two tables that swap names don't pull each other's guests along.
 */
export async function saveHall(db: Database, clientId: string, eventId: string, hall: Hall): Promise<Hall> {
  const problem = hallProblem(hall);
  if (problem) throw new InviteError("CONFLICT", problem);

  const before = await getHall(db, clientId, eventId);
  const after = new Map(hall.tables.map((table) => [table.id, table]));
  const moves = new Map<string, string | null>();
  for (const old of before.tables) {
    const next = after.get(old.id);
    if (!next) moves.set(labelKey(old.label), null);
    else if (next.label !== old.label) moves.set(labelKey(old.label), next.label);
  }

  if (moves.size > 0) {
    const seated = await db
      .select({ id: partyTable.id, seatLabel: partyTable.seatLabel })
      .from(partyTable)
      .where(and(seatedOf(clientId, eventId), isNotNull(partyTable.seatLabel)));
    const byTarget = new Map<string | null, string[]>();
    for (const guest of seated) {
      const key = labelKey(guest.seatLabel!);
      if (!moves.has(key)) continue;
      const target = moves.get(key)!;
      byTarget.set(target, [...(byTarget.get(target) ?? []), guest.id]);
    }
    for (const [target, ids] of byTarget) await setSeats(db, clientId, eventId, ids, target);
  }

  await db
    .update(event)
    .set({ tables: JSON.stringify(hall) })
    .where(and(eq(event.clientId, clientId), eq(event.id, eventId)));
  return hall;
}

/** Seats guests at one table, or unseats them when `label` is null. */
export async function seatParties(db: Database, clientId: string, eventId: string, partyIds: string[], label: string | null): Promise<void> {
  let name: string | null = null;
  if (label !== null) {
    const table = (await getHall(db, clientId, eventId)).tables.find((t) => labelKey(t.label) === labelKey(label));
    if (!table) throw new InviteError("NOT_FOUND", "Table not found");
    name = table.label;
  }
  const ids = [...new Set(partyIds)];
  if ((await setSeats(db, clientId, eventId, ids, name)) !== ids.length) throw new InviteError("NOT_FOUND", "Party not found");
}
