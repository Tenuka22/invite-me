import type { PartyView } from "@invite-me/api/invites/store";

import type { LeafCounts } from "@/components/betel";
import { STATUS, guestStatus } from "@/components/guest-status";

export const NONE: LeafCounts = { coming: 0, maybe: 0, declined: 0, waiting: 0 };

/** Seats of one family by answer. A family can come with fewer people than invited; the empty seats count as not coming. */
export function partyLeaves(party: PartyView): LeafCounts {
  const leaf = STATUS[guestStatus(party)].leaf;
  if (!leaf) return NONE;
  if (leaf === "coming") return { ...NONE, coming: party.confirmedSeats, declined: Math.max(0, party.seats - party.confirmedSeats) };
  return { ...NONE, [leaf]: party.seats };
}
