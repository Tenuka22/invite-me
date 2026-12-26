import { type Occasion, occasionOf, ROLE_NAMES } from "@invite-me/api/invites/card";
import type { Person, Place } from "@invite-me/api/invites/partners";
import { type MemberAge, RELATIONS, type Relation, type Side } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { useQuery } from "@tanstack/react-query";

import { AGE_LABELS, GENDER_LABELS } from "@/components/age-figure";
import { titleCase } from "@/components/invitation-card";
import { orpc } from "@/utils/orpc";

export const MEMBER_AGE_LABELS: Record<MemberAge, string> = { child: "Child", teen: AGE_LABELS.teen, adult: AGE_LABELS.adult, forties: AGE_LABELS.forties, elder: AGE_LABELS.elder };

export const RELATION_LABELS: Record<Relation, string> = { family: "Family", friend: "Friends", work: "Work", neighbour: "Neighbours", other: "Other" };

export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "si", label: "සිංහල" },
] as const;
export type Language = (typeof LANGUAGES)[number]["value"];

/** A choice nobody has made yet, for controls that always show one option as picked. */
export const NOT_SAID = "none";

export const RELATION_OPTIONS = RELATIONS.map((value) => ({ value, label: RELATION_LABELS[value] }));

/** The couple's names, in their order on the card. */
export type Couple = readonly [string, string];

export function useCouple(eventId: string): Couple | null {
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id: eventId } }));
  const card = invitation.data?.card;
  // Only a wedding has two sides; a birthday's guests are all one list.
  return card && occasionOf(card) === "wedding" ? [titleCase(card.name1), titleCase(card.name2)] : null;
}

export function useOccasion(eventId: string): Occasion | null {
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id: eventId } }));
  return invitation.data ? occasionOf(invitation.data.card) : null;
}

export function sideOptions(couple: Couple) {
  return couple.map((name, i) => ({ value: String(i + 1), label: `${name}'s` }));
}

export function toSide(value: string): Side | null {
  return value === "1" ? 1 : value === "2" ? 2 : null;
}

/** "Binuri's guest", or null when nobody has said whose guest they are. */
export function whoseGuest(side: Side | null, couple: Couple | null) {
  return side && couple ? `${couple[side - 1]}'s guest` : null;
}

const placesFor = (occasion: Occasion): readonly { place: Place; label: string }[] => [
  { place: 1, label: ROLE_NAMES[occasion][0] },
  { place: 2, label: ROLE_NAMES[occasion][1] },
  { place: "other", label: "Other 1" },
  { place: "other", label: "Other 2" },
  { place: "other", label: "Other 3" },
];

/** The five places with whoever holds each. A planner, and anyone who hasn't said who they are, holds none. */
export function seated(people: readonly Person[], occasion: Occasion) {
  const others = people.filter((p) => p.place === "other");
  return placesFor(occasion).map(({ place, label }, i) => ({ place, label, person: place === "other" ? others[i - 2] : people.find((p) => p.place === place) }));
}

export const peopleCount = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
export const seatCount = (n: number) => `${n} ${n === 1 ? "seat" : "seats"}`;

/** "3 of 4 coming", "Coming", "Maybe", "Can't come" or "No answer yet". */
export function answerText({ rsvp, confirmedSeats, seats }: Pick<PartyView, "rsvp" | "confirmedSeats" | "seats">) {
  if (rsvp === "yes") return seats === 1 ? "Coming" : confirmedSeats === seats ? `All ${seats} coming` : `${confirmedSeats} of ${seats} coming`;
  return rsvp === "maybe" ? "Maybe" : rsvp === "no" ? "Can't come" : "No answer yet";
}

/** "Nimal (40s+, male); Child (female)": the people the host described, for a spreadsheet cell. */
export function peopleText(party: PartyView) {
  return party.members
    .map(({ name, age, gender }) => {
      const words = [age && MEMBER_AGE_LABELS[age], gender && GENDER_LABELS[gender].toLowerCase()].filter(Boolean);
      const [first, ...rest] = name ? [name, ...words] : words;
      return rest.length > 0 ? `${first} (${rest.join(", ")})` : first;
    })
    .join("; ");
}
