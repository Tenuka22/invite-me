import type { Party, Side } from "./party";

/*
 * The game of tag between the couple's two sides. Every tag takes one person from each side out of the
 * chase, so whoever still has someone running has more people coming. That is what makes the winner
 * follow the replies however well either side plays, as long as the chase starts from `runnersFor`.
 */

type Guest = Pick<Party, "id" | "displayName" | "members" | "side" | "rsvp" | "confirmedSeats" | "revoked">;

export type TagScore = {
  /** People coming on each side. */
  one: number;
  two: number;
  /** People coming whom nobody has put on a side. They count for neither. */
  unassigned: number;
  winner: Side | "draw" | null;
  /** How many more people the winner has. */
  lead: number;
};

export type Runner = { id: string; partyId: string; name: string; side: Side };

/** The most runners a side has in the chase. More faces than this are too small to follow on a phone. */
export const MAX_RUNNERS = 24;

const isComing = (guest: Guest) => guest.rsvp === "yes" && !guest.revoked && guest.confirmedSeats > 0;

/** The result: more people coming wins, equal is a draw, and `null` until someone on a side is coming. */
export function tagScore(guests: readonly Guest[]): TagScore {
  let [one, two, unassigned] = [0, 0, 0];
  for (const guest of guests) {
    if (!isComing(guest)) continue;
    if (guest.side === 1) one += guest.confirmedSeats;
    else if (guest.side === 2) two += guest.confirmedSeats;
    else unassigned += guest.confirmedSeats;
  }
  return { one, two, unassigned, winner: one + two === 0 ? null : one === two ? "draw" : one > two ? 1 : 2, lead: Math.abs(one - two) };
}

/**
 * The planner's name when a planner's wedding has guests and every one of them was added by the planner:
 * the bride and groom haven't done a thing, so the planner wins. `null` otherwise. A guest with no recorded
 * adder is the owner's, as everywhere else.
 */
export function plannerWin(people: readonly { userId: string; name: string; email: string; planner: boolean }[], guests: readonly Pick<Party, "invitedBy" | "revoked">[]): string | null {
  const planner = people.find((person) => person.planner);
  const added = guests.filter((guest) => !guest.revoked);
  if (!planner || added.length === 0 || added.some((guest) => guest.invitedBy !== null && guest.invitedBy !== planner.userId)) return null;
  return planner.name || planner.email;
}

/** How many runners each side gets. Past `max` both shrink together, and the side that is ahead stays ahead. */
export function runnerCounts({ one, two }: Pick<TagScore, "one" | "two">, max = MAX_RUNNERS): [number, number] {
  const most = Math.max(one, two);
  if (most <= max) return [one, two];
  const shrink = (count: number) => (count === most ? max : count === 0 ? 0 : Math.min(max - 1, Math.max(1, Math.round((count * max) / most))));
  return [shrink(one), shrink(two)];
}

/** One runner for each person coming, capped by `runnerCounts`. The guests in `first` are never left out by the cap. */
export function runnersFor(guests: readonly Guest[], first: ReadonlySet<string> = new Set(), max = MAX_RUNNERS): Runner[] {
  const coming = guests.filter(isComing);
  const ordered = [...coming.filter((g) => first.has(g.id)), ...coming.filter((g) => !first.has(g.id))];
  const counts = runnerCounts(tagScore(guests), max);
  return ([1, 2] as const).flatMap((side) =>
    ordered
      .filter((guest) => guest.side === side)
      .flatMap((guest) => people(guest, side))
      .slice(0, counts[side - 1]),
  );
}

/** The people one guest brings. Fewer than were invited may come, and then nobody knows which of them, so all go by the guest's name. */
function people(guest: Guest, side: Side): Runner[] {
  const known = guest.members.length <= guest.confirmedSeats;
  return Array.from({ length: guest.confirmedSeats }, (_, i) => ({
    id: `${guest.id}:${i}`,
    partyId: guest.id,
    name: (known ? guest.members[i]?.name : null) ?? guest.displayName,
    side,
  }));
}
