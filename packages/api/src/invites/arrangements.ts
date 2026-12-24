import { GENDERS, type Gender, MEMBER_AGES, type Member, type MemberAge, type Party, type Relation, RELATIONS, type Side } from "./party";

export type AgeKey = MemberAge | "unknown";
export type GenderKey = Gender | "unknown";
/** How many people there are of each age and gender. `unknown` is never guessed away. */
export type People = Record<AgeKey, Record<GenderKey, number>>;
/** People who said yes, and people who said maybe. */
export type Tally = { coming: number; maybe: number };
/** One guest who is coming or might, and how many of their people we can't describe fully. */
export type Placed<P> = Tally & { party: P; untold: number; /** Everyone is described, but only some are coming and we don't know which. */ unsureWho: boolean };

export type Arrangements<P> = Tally & {
  people: { coming: People; maybe: People };
  /** Guests with no answer yet. None of the other numbers count them. */
  waiting: { guests: number; seats: number };
  sides: (Tally & { side: Side | null })[];
  relations: (Tally & { relation: Relation | null })[];
  /** By seat label, in reading order. Guests without one come last, under `null`. */
  tables: (Tally & { label: string | null; guests: Placed<P>[] })[];
  /** Guests with someone missing an age or gender. */
  toFill: Placed<P>[];
};

type Counted = Pick<Party, "invitedAs" | "ageGroup" | "gender" | "seats" | "members" | "rsvp" | "confirmedSeats" | "revoked" | "side" | "relation" | "seatLabel">;
type Known = Pick<Member, "age" | "gender">;

const AGE_KEYS: readonly AgeKey[] = [...MEMBER_AGES, "unknown"];

function noPeople(): People {
  return Object.fromEntries(AGE_KEYS.map((age) => [age, { female: 0, male: 0, unknown: 0 }])) as People;
}

/** What the host told us about the people in one party; never more than its seats, often fewer. */
function knownPeople(party: Counted): readonly Known[] {
  if (party.members.length > 0) return party.members;
  const age = party.ageGroup === "family" ? null : party.ageGroup;
  if (party.invitedAs === "single") return [{ age, gender: party.gender }];
  // The party's gender is the first of the two. The other is not assumed.
  if (party.invitedAs === "couple") return [{ age, gender: party.gender }, { age, gender: null }];
  // A group's age only picks its picture, so it says nothing about each person.
  return [];
}

/**
 * Describes `count` people out of a party. When fewer come than were invited we don't know who stays away, so only what
 * holds whoever it is gets counted: with 2 adults and 2 children invited and 3 coming, that is 1 adult and 1 child.
 */
function describe(party: Counted, count: number): People {
  const people = noPeople();
  const absent = party.seats - count;
  const known = knownPeople(party);
  let left = count;
  for (const age of AGE_KEYS) {
    const same = known.filter((p) => (p.age ?? "unknown") === age);
    let ofAge = Math.max(0, same.length - absent);
    left -= ofAge;
    for (const gender of GENDERS) {
      const sure = Math.max(0, same.filter((p) => p.gender === gender).length - absent);
      people[age][gender] = sure;
      ofAge -= sure;
    }
    people[age].unknown = ofAge;
  }
  people.unknown.unknown += left;
  return people;
}

function addPeople(to: People, from: People) {
  for (const age of AGE_KEYS) for (const gender of [...GENDERS, "unknown"] as const) to[age][gender] += from[age][gender];
}

const sum = (row: Record<GenderKey, number>) => row.female + row.male + row.unknown;
const tableKey = (label: string | null) => label?.trim().toLowerCase().replace(/\s+/g, " ") || null;
const byLabel = new Intl.Collator("en", { numeric: true });

/** The guest list as the caterer, the hall and the seating need it. Guests whose link is off are left out, as in the reply count. */
export function arrange<P extends Counted>(parties: readonly P[]): Arrangements<P> {
  const people = { coming: noPeople(), maybe: noPeople() };
  const waiting = { guests: 0, seats: 0 };
  const guests: Placed<P>[] = [];
  for (const party of parties) {
    if (party.revoked || party.rsvp === "no") continue;
    if (party.rsvp === "pending") {
      waiting.guests += 1;
      waiting.seats += party.seats;
      continue;
    }
    const coming = party.rsvp === "yes" ? party.confirmedSeats : 0;
    const maybe = party.rsvp === "maybe" ? party.seats : 0;
    const count = coming + maybe;
    const described = describe(party, count);
    addPeople(people[party.rsvp === "yes" ? "coming" : "maybe"], described);
    const told = MEMBER_AGES.reduce((n, age) => n + described[age].female + described[age].male, 0);
    const complete = knownPeople(party).filter((p) => p.age && p.gender).length === party.seats;
    guests.push({ party, coming, maybe, untold: count - told, unsureWho: told < count && complete });
  }

  const tally = (some: readonly Placed<P>[]): Tally => ({ coming: some.reduce((n, g) => n + g.coming, 0), maybe: some.reduce((n, g) => n + g.maybe, 0) });
  const filled = (t: Tally) => t.coming + t.maybe > 0;
  const tables = Map.groupBy(guests, (g) => tableKey(g.party.seatLabel));
  return {
    ...tally(guests),
    people,
    waiting,
    sides: ([1, 2, null] as const).map((side) => ({ side, ...tally(guests.filter((g) => g.party.side === side)) })).filter(filled),
    relations: [...RELATIONS, null].map((relation) => ({ relation, ...tally(guests.filter((g) => g.party.relation === relation)) })).filter(filled),
    tables: [...tables]
      .map(([key, seated]) => ({ label: key === null ? null : seated[0]!.party.seatLabel!.trim(), ...tally(seated), guests: seated }))
      .sort((a, b) => (a.label === null ? 1 : b.label === null ? -1 : byLabel.compare(a.label, b.label))),
    toFill: guests.filter((g) => g.untold > 0),
  };
}

/** The same people in the groups a caterer asks for. Each person is in exactly one, so they add up to everyone. */
export function headline(people: People) {
  const grown = (gender: GenderKey) => people.adult[gender] + people.forties[gender] + people.elder[gender];
  return { women: grown("female"), men: grown("male"), adults: grown("unknown"), teens: sum(people.teen), children: sum(people.child), unknown: sum(people.unknown) };
}
