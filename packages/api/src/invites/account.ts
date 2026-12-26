import { eq, or, isNotNull, and } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { user } from "@invite-me/db/schema/auth";
import { client, event, eventAdmin } from "@invite-me/db/schema/invites";

import { type Card, cardSchema, DEFAULT_CARD, occasionOf } from "./card";
import { InviteError, type Side } from "./party";
import { createInvitation, ensureClient, type InvitationView } from "./store";

/**
 * How someone uses the app, kept in `user.role`. A planner looks after many celebrations for other people; anyone
 * else looks after their own. Whether they are the bride, the groom, the birthday person or the host is said for
 * each invitation. `null` until they say.
 */
export const ACCOUNT_TYPES = ["planner", "personal"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/** `canWed`: whether they may start another wedding. Birthdays are never limited. */
export type Account = { type: AccountType | null; canCreate: boolean; canWed: boolean };

/** Accounts made before roles belonged to each invitation are stored as "bride" or "groom". */
export const typeOfRole = (role: string | null | undefined): AccountType | null =>
  role === "planner" ? "planner" : role === "personal" || role === "bride" || role === "groom" ? "personal" : null;

export async function accountType(db: Database, userId: string): Promise<AccountType | null> {
  const [row] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1);
  return typeOfRole(row?.role);
}

/** The weddings someone made or was let into. */
async function weddings(db: Database, userId: string): Promise<number> {
  const rows = await db
    .select({ card: event.card })
    .from(event)
    .innerJoin(client, eq(client.id, event.clientId))
    .leftJoin(eventAdmin, and(eq(eventAdmin.eventId, event.id), eq(eventAdmin.userId, userId)))
    .where(or(eq(client.userId, userId), isNotNull(eventAdmin.id)));
  return rows.filter((row) => occasionOf(row.card ? cardSchema.parse(JSON.parse(row.card)) : DEFAULT_CARD) === "wedding").length;
}

export async function getAccount(db: Database, userId: string): Promise<Account> {
  const type = await accountType(db, userId);
  return { type, canCreate: type !== null, canWed: type === "planner" || (type !== null && (await weddings(db, userId)) === 0) };
}


export async function setAccountType(db: Database, userId: string, type: AccountType): Promise<void> {
  const made = await weddings(db, userId);
  if (type !== "planner" && made > 1) throw new InviteError("NOT_ALLOWED", `You look after ${made} weddings, so your account stays a planner's.`);
  await db.update(user).set({ role: type }).where(eq(user.id, userId));
}

/** `as` is the role the maker takes on this invitation: 1 the bride or birthday person, 2 the groom or host. A planner takes none. */
export async function createForAccount(db: Database, userId: string, preset: Card["preset"], look: Card["look"], as?: Side): Promise<InvitationView> {
  const { type, canWed } = await getAccount(db, userId);
  if (!type) throw new InviteError("NOT_ALLOWED", "First say how you'll use Invite Me.");
  if (occasionOf({ preset }) === "wedding" && !canWed) throw new InviteError("NOT_ALLOWED", "Your account is for one wedding. Switch to a planner account in your profile to make more.");
  const made = await createInvitation(db, await ensureClient(db, userId), preset, look);
  if (type === "personal" && as) await db.update(event).set({ ownerSide: as }).where(eq(event.id, made.id));
  return made;
}
