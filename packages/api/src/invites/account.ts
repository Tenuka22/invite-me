import { eq, or, isNotNull, and } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { user } from "@invite-me/db/schema/auth";
import { client, event, eventAdmin } from "@invite-me/db/schema/invites";

import type { Card } from "./card";
import { InviteError, type Side } from "./party";
import { chooseSide } from "./partners";
import { createInvitation, ensureClient, type InvitationView } from "./store";

/**
 * How someone uses the app, kept in `user.role`. A planner looks after many weddings and invites each bride
 * and groom; a bride or groom looks after their own, one. `null` until they say.
 */
export const ACCOUNT_TYPES = ["planner", "bride", "groom"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export type Account = { type: AccountType | null; canCreate: boolean };

/** Side 1 is the card's first name, the bride's; side 2 the groom's. */
export const sideOf = (type: AccountType | null): Side | null => (type === "bride" ? 1 : type === "groom" ? 2 : null);

export async function accountType(db: Database, userId: string): Promise<AccountType | null> {
  const [row] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1);
  return ACCOUNT_TYPES.find((type) => type === row?.role) ?? null;
}

/** Ids of the weddings someone made or was let into. */
async function managed(db: Database, userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: event.id })
    .from(event)
    .innerJoin(client, eq(client.id, event.clientId))
    .leftJoin(eventAdmin, and(eq(eventAdmin.eventId, event.id), eq(eventAdmin.userId, userId)))
    .where(or(eq(client.userId, userId), isNotNull(eventAdmin.id)));
  return rows.map((row) => row.id);
}

export async function getAccount(db: Database, userId: string): Promise<Account> {
  const type = await accountType(db, userId);
  return { type, canCreate: type === "planner" || (type !== null && (await managed(db, userId)).length === 0) };
}

export async function setAccountType(db: Database, userId: string, type: AccountType): Promise<void> {
  const events = await managed(db, userId);
  if (type !== "planner" && events.length > 1) {
    throw new InviteError("NOT_ALLOWED", `You look after ${events.length} weddings, so your account stays a planner's.`);
  }
  await db.update(user).set({ role: type }).where(eq(user.id, userId));
  const side = sideOf(type);
  if (side && events[0]) await chooseSide(db, userId, events[0], side);
}

export async function createForAccount(db: Database, userId: string, preset: Card["preset"], look: Card["look"]): Promise<InvitationView> {
  const { type, canCreate } = await getAccount(db, userId);
  if (!type) throw new InviteError("NOT_ALLOWED", "First say how you'll use Invite Me.");
  if (!canCreate) throw new InviteError("NOT_ALLOWED", "Your account is for one wedding. Switch to a planner account in your profile to make more.");
  const made = await createInvitation(db, await ensureClient(db, userId), preset, look);
  const side = sideOf(type);
  if (side) await db.update(event).set({ ownerSide: side }).where(eq(event.id, made.id));
  return made;
}
