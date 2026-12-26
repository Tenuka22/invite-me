import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { user } from "./auth";

const now = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;

/** One row per logged-in host. Guest links derive from the server key. */
export const client = sqliteTable(
  "client",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
  },
  (table) => [uniqueIndex("client_userId_uq").on(table.userId)],
);

/** One row per invitation. A host may have many. */
export const event = sqliteTable(
  "event",
  {
    id: text("id").primaryKey(),
    clientId: text("client_id")
      .notNull()
      .references(() => client.id),
    eventType: text("event_type").notNull(),
    preset: text("preset").notNull(),
    /** JSON card content, validated by the API. Null means template defaults. */
    card: text("card"),
    /** Goes up on every save, so two people editing the card can't silently overwrite each other. */
    rev: integer("rev").default(0).notNull(),
    /** SHA-256 of the open partner link's secret; null when there is none. A link works once. */
    partnerInvite: text("partner_invite"),
    partnerInviteExpiresAt: integer("partner_invite_expires_at", { mode: "timestamp_ms" }),
    /** A second open link, for the groom, so a planner can ask both at once. */
    groomInvite: text("groom_invite"),
    groomInviteExpiresAt: integer("groom_invite_expires_at", { mode: "timestamp_ms" }),
    /** A third, for someone else who helps. */
    otherInvite: text("other_invite"),
    otherInviteExpiresAt: integer("other_invite_expires_at", { mode: "timestamp_ms" }),
    /** Seats each side may invite before the host is asked about it. See `invites/village`. */
    brideLimit: integer("bride_limit").default(150).notNull(),
    groomLimit: integer("groom_limit").default(150).notNull(),
    /** Which of the couple the owner is: 1 for the card's first name, 2 for the second. Null until they say. */
    ownerSide: integer("owner_side"),
    /** The hall: JSON `Hall`, or `Table[]` in older plans; read by `parseHall` in `invites/hall`. Null until the host adds a table. */
    tables: text("tables"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
  },
  (table) => [index("event_clientId_idx").on(table.clientId)],
);
/** Each party belongs to one invitation; the guest sees that invitation's card. Null only on rows created before invitations existed. */
export const party = sqliteTable(
  "party",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id").references(() => event.id),
    clientId: text("client_id")
      .notNull()
      .references(() => client.id),
    displayName: text("display_name").notNull(),
    invitedAs: text("invited_as").notNull(),
    /** teen | adult | forties | elder | family; null when the host did not pick one. */
    ageGroup: text("age_group"),
    /** female | male; the host's figure pick. Null falls back to a guess from the name. */
    gender: text("gender"),
    seats: integer("seats").notNull(),
    seatLabel: text("seat_label"),
    rules: text("rules"),
    /** The user who added this guest. Null on guests from before this was kept; the owner added those. */
    invitedBy: text("invited_by"),
    /** Whose guest this is: 1 for the card's first name, 2 for the second. Null when nobody has said. */
    side: integer("side"),
    /** How the couple know them: family | friend | work | neighbour | other. */
    relation: text("relation"),
    /** A married couple, or a family headed by one. */
    married: integer("married", { mode: "boolean" }).default(false).notNull(),
    /** JSON list of the people the seats are for: name, age group and gender, each optional. Null when not filled in. */
    members: text("members"),
    /** Invited in person or by phone: they get no link, and the host records their answer. */
    offline: integer("offline", { mode: "boolean" }).default(false).notNull(),
    locale: text("locale").notNull(),
    shared: integer("shared", { mode: "boolean" }).default(false).notNull(),
    revoked: integer("revoked", { mode: "boolean" }).default(false).notNull(),
    opens: integer("opens").default(0).notNull(),
    firstOpenedAt: integer("first_opened_at", { mode: "timestamp_ms" }),
    lastOpenedAt: integer("last_opened_at", { mode: "timestamp_ms" }),
    rsvp: text("rsvp").default("pending").notNull(),
    /** Who gave the current answer: guest | host. Null while there is none, and on answers from before this was kept. */
    rsvpBy: text("rsvp_by"),
    confirmedSeats: integer("confirmed_seats").default(0).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
  },
  (table) => [index("party_clientId_idx").on(table.clientId)],
);

/**
 * The partners who manage an invitation with its creator, let in through a partner link. The creator has no
 * row here: they own the invitation through `event.client_id`.
 */
export const eventAdmin = sqliteTable(
  "event_admin",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => event.id),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
    /** "other" for someone who helps without being the bride or groom; "admin" for everyone else. */
    role: text("role").notNull().default("admin"),
    /** Which of the couple this partner stands with, as `event.owner_side`. */
    side: integer("side"),
    grantedAt: integer("granted_at", { mode: "timestamp_ms" }).default(now).notNull(),
  },
  (table) => [uniqueIndex("event_admin_event_user_uq").on(table.eventId, table.userId)],
);

/** Fixed-window request counters for abuse limits. `bucket` is a hash; raw client addresses are never stored. */
export const rateLimits = sqliteTable("rate_limits", {
  bucket: text("bucket").primaryKey(),
  count: integer("count").notNull(),
  windowStart: integer("window_start").notNull(),
});
