export class InviteError extends Error {
  constructor(
    readonly code: "INVALID_INPUT" | "REVOKED" | "SEATS_EXCEEDED" | "NOT_FOUND" | "CONFLICT" | "NOT_ALLOWED" | "VILLAGE_FULL",
    message: string,
  ) {
    super(message);
    this.name = "InviteError";
  }
}

export type InvitedAs = "single" | "couple" | "group";
export const AGE_GROUPS = ["teen", "adult", "forties", "elder", "family"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];
export const GENDERS = ["female", "male"] as const;
export type Gender = (typeof GENDERS)[number];
export const RELATIONS = ["family", "friend", "work", "neighbour", "other"] as const;
export type Relation = (typeof RELATIONS)[number];
export const MEMBER_AGES = ["child", "teen", "adult", "forties", "elder"] as const;
export type MemberAge = (typeof MEMBER_AGES)[number];
/** One person among a guest's seats. Everything is optional: hosts fill in what they know. */
export type Member = { name: string | null; age: MemberAge | null; gender: Gender | null };
/** One of the couple, by their place on the card: 1 is the first name, 2 the second. */
export type Side = 1 | 2;
export type RsvpStatus = "pending" | "yes" | "maybe" | "no";
export type PartyStatus = "created" | "shared" | "opened" | "responded" | "revoked";

export type Party = {
  id: string;
  /** Invitation this guest belongs to. Null only for guests created before invitations were separate. */
  eventId: string | null;
  displayName: string;
  invitedAs: InvitedAs;
  /** Who the host is inviting, so the guest page can address them suitably (larger type for elders). */
  ageGroup: AgeGroup | null;
  /** The host's figure choice. Null means guess one from the name, or show the neutral drawing. */
  gender: Gender | null;
  seats: number;
  seatLabel: string | null;
  rules: string | null;
  /** The user who added them. Null on older guests, which the owner added. */
  invitedBy: string | null;
  side: Side | null;
  relation: Relation | null;
  /** A married couple, or a family headed by one. */
  married: boolean;
  /** The people the seats are for, as far as the host knows; never more than `seats`. */
  members: Member[];
  /** Invited in person or by phone: no link is sent, and the host records their answer. */
  offline: boolean;
  locale: string;
  shared: boolean;
  opens: number;
  firstOpenedAt: number | null;
  lastOpenedAt: number | null;
  rsvp: RsvpStatus;
  /** Who gave the answer. Null without one, and on older answers. */
  rsvpBy: "guest" | "host" | null;
  confirmedSeats: number;
  revoked: boolean;
};

/** What the host decides about a guest, when adding them and when editing. */
export type PartyDetails = {
  displayName: string;
  invitedAs: InvitedAs;
  ageGroup?: AgeGroup | null;
  gender?: Gender | null;
  /** Required for `group`; ignored otherwise. */
  groupSize?: number;
  seatLabel?: string | null;
  rules?: string | null;
  relation?: Relation | null;
  married?: boolean;
  members?: readonly Member[];
  offline?: boolean;
};

export type CreatePartyInput = PartyDetails & { id: string; eventId: string; locale: string; invitedBy?: string | null; side?: Side | null };

const MAX_NAME = 80;
const MAX_LABEL = 80;
const MAX_RULES = 500;
export const MAX_GROUP_SEATS = 50;
/** Guests that can be added in one go. */
export const MAX_BULK = 100;

export function seatsFor(invitedAs: InvitedAs, groupSize?: number): number {
  if (invitedAs === "single") return 1;
  if (invitedAs === "couple") return 2;
  if (!Number.isInteger(groupSize) || groupSize! < 1 || groupSize! > MAX_GROUP_SEATS) {
    throw new InviteError(
      "INVALID_INPUT",
      `Group size must be a whole number from 1 to ${MAX_GROUP_SEATS}`,
    );
  }
  return groupSize!;
}

function trimmedOrNull(value: string | null | undefined, max: number, field: string): string | null {
  const v = value?.trim() ?? "";
  if (v.length > max) throw new InviteError("INVALID_INPUT", `${field} is longer than ${max} characters`);
  return v === "" ? null : v;
}

/** Checks and tidies the host's input. Throws InviteError on anything out of range. */
export function partyDetails(input: PartyDetails) {
  const displayName = input.displayName.trim();
  if (displayName === "" || displayName.length > MAX_NAME) {
    throw new InviteError("INVALID_INPUT", `Name must be 1 to ${MAX_NAME} characters`);
  }
  return {
    displayName,
    invitedAs: input.invitedAs,
    ageGroup: input.ageGroup ?? null,
    gender: input.gender ?? null,
    seats: seatsFor(input.invitedAs, input.groupSize),
    seatLabel: trimmedOrNull(input.seatLabel, MAX_LABEL, "Seat label"),
    rules: trimmedOrNull(input.rules, MAX_RULES, "Rules"),
    relation: input.relation ?? null,
    married: input.invitedAs !== "single" && (input.married ?? false),
    members: members(input),
    offline: input.offline ?? false,
  };
}

function members({ members: list = [], invitedAs, groupSize }: PartyDetails): Member[] {
  const tidy = list.map((m) => ({ name: trimmedOrNull(m.name, MAX_NAME, "A family member's name"), age: m.age, gender: m.gender }));
  // Rows left blank say nothing.
  const filled = tidy.filter((m) => m.name !== null || m.age !== null || m.gender !== null);
  const seats = seatsFor(invitedAs, groupSize);
  if (filled.length > seats) {
    throw new InviteError("INVALID_INPUT", `There are ${filled.length} people but ${seats} ${seats === 1 ? "seat" : "seats"}. Add seats or remove people.`);
  }
  return filled;
}

export function createParty(input: CreatePartyInput): Party {
  return {
    id: input.id,
    eventId: input.eventId,
    ...partyDetails(input),
    invitedBy: input.invitedBy ?? null,
    side: input.side ?? null,
    locale: input.locale,
    shared: false,
    opens: 0,
    firstOpenedAt: null,
    lastOpenedAt: null,
    rsvp: "pending",
    rsvpBy: null,
    confirmedSeats: 0,
    revoked: false,
  };
}

function assertActive(party: Party): void {
  if (party.revoked) throw new InviteError("REVOKED", "This invitation is no longer available");
}

export function markShared(party: Party): Party {
  assertActive(party);
  return { ...party, shared: true };
}

/** Records one successful render of the card. Call only after the client has rendered. */
export function recordOpen(party: Party, now: number): Party {
  assertActive(party);
  return {
    ...party,
    opens: party.opens + 1,
    firstOpenedAt: party.firstOpenedAt ?? now,
    lastOpenedAt: now,
  };
}

/**
 * `yes` must carry a head-count of 1..seats. `maybe` and `no` carry none.
 * Calling again replaces the previous answer.
 */
export function setRsvp(party: Party, status: Exclude<RsvpStatus, "pending">, headCount?: number, by: "guest" | "host" = "guest"): Party {
  if (by === "guest") assertActive(party);
  if (status !== "yes") {
    return { ...party, rsvp: status, rsvpBy: by, confirmedSeats: 0 };
  }
  if (!Number.isInteger(headCount) || headCount! < 1) {
    throw new InviteError("INVALID_INPUT", "Please enter how many people are coming");
  }
  if (headCount! > party.seats) {
    throw new InviteError("SEATS_EXCEEDED", `Only ${party.seats} seat(s) were reserved${by === "guest" ? " for you" : ""}`);
  }
  return { ...party, rsvp: "yes", rsvpBy: by, confirmedSeats: headCount! };
}

export function statusOf(party: Party): PartyStatus {
  if (party.revoked) return "revoked";
  if (party.rsvp !== "pending") return "responded";
  if (party.opens > 0) return "opened";
  if (party.shared) return "shared";
  return "created";
}
