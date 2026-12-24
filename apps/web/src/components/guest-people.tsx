import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { coupleNames } from "@invite-me/api/invites/parse-guests";
import { type AgeGroup, GENDERS, type Gender, type InvitedAs, MAX_GROUP_SEATS, MEMBER_AGES, type Member, type MemberAge } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { Button, Input, NumberField, RadioGroup, Select } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { X } from "lucide-react";

import { AgeFigure, GENDER_LABELS } from "@/components/age-figure";
import { guessGender } from "@/lib/guess-gender";
import { MEMBER_AGE_LABELS, NOT_SAID, peopleCount } from "@/lib/guest-labels";

/**
 * One person in the form. An `undefined` name follows the guest's name ("Kasun & Dilini" fills in both), and an
 * `undefined` gender follows the person's name. Anything the host picks, or clears, wins.
 */
export type PersonDraft = { key: number; name?: string; age: MemberAge | null; gender?: Gender | null };

let lastKey = 0;
const blank = (more: Partial<PersonDraft> = {}): PersonDraft => ({ key: ++lastKey, age: null, ...more });

/** What the form starts from. Guests saved before the people list keep their age and gender on the guest itself. */
export function draftPeople(party: PartyView | undefined): PersonDraft[] {
  if (!party) return [];
  const known = party.invitedAs === "couple" ? coupleNames(party.displayName) : null;
  /** A saved blank over a name we could guess from means the host cleared it; keep it cleared. */
  const kept = (gender: Gender | null, name: string) => gender ?? (guessGender(name) ? null : undefined);
  if (party.members.length > 0) {
    const drafts = party.members.map((m, i) => {
      if (party.invitedAs === "single") return blank({ age: m.age, gender: kept(m.gender, party.displayName) });
      if (party.invitedAs === "group") return blank({ name: m.name ?? "", age: m.age, gender: kept(m.gender, m.name ?? "") });
      return blank({ name: m.name === (known?.[i] ?? null) ? undefined : (m.name ?? ""), age: m.age, gender: kept(m.gender, m.name ?? "") });
    });
    if (party.invitedAs !== "couple" || drafts.length > 1) return drafts;
    // Nothing was said about the other one of the two, so they were not saved. Don't name them after this one.
    const other = blank({ name: "" });
    const isSecond = party.members[0]!.name !== null && party.members[0]!.name === known?.[1];
    return isSecond ? [other, blank({ age: drafts[0]!.age, gender: drafts[0]!.gender })] : [drafts[0]!, other];
  }
  if (party.invitedAs === "group") return [];
  const age = party.ageGroup === "family" ? null : party.ageGroup;
  const first = blank({ age, gender: party.gender ?? undefined });
  return party.invitedAs === "couple" ? [first, blank({ age })] : [first];
}

/** The people as the form shows them: exactly one or two for a person or a couple, as many as were added for a group. */
function shownPeople(drafts: readonly PersonDraft[], invitedAs: InvitedAs, displayName: string) {
  const size = invitedAs === "single" ? 1 : invitedAs === "couple" ? 2 : drafts.length;
  const names = invitedAs === "single" ? [displayName] : invitedAs === "couple" ? coupleNames(displayName) : null;
  return Array.from({ length: size }, (_, i) => {
    const draft = drafts[i];
    const name = (invitedAs === "single" ? undefined : draft?.name) ?? names?.[i] ?? "";
    const guessed = draft?.gender === undefined ? guessGender(name) : null;
    // A person or a couple keeps its row by place, so typing into an empty one doesn't lose the cursor.
    return { key: invitedAs === "group" ? draft!.key : i, name, age: draft?.age ?? null, gender: draft?.gender === undefined ? guessed : draft.gender, guessed: guessed !== null };
  });
}

/** The people as they are saved, and the age and gender that pick a guest's picture and the greeting on their card. */
export function savedPeople(drafts: readonly PersonDraft[], invitedAs: InvitedAs, displayName: string, seats: number, party?: PartyView): { members: Member[]; ageGroup: AgeGroup | null; gender: Gender | null } {
  const people = shownPeople(drafts, invitedAs, displayName);
  const members = people.map(({ name, age, gender }) => ({ name: invitedAs === "single" ? null : name.trim() || null, age, gender }));
  const gender = invitedAs === "group" ? null : (people[0]?.gender ?? null);
  const ages = people.flatMap((p) => (p.age ? [p.age] : []));
  if (ages.length === 0) {
    // Guests saved before the people list keep what picked their greeting.
    const old = party && party.members.length === 0 && party.invitedAs === invitedAs && (invitedAs === "group" || party.ageGroup === "family") ? party.ageGroup : null;
    return { members, gender, ageGroup: old ?? (invitedAs === "group" ? "family" : null) };
  }
  const elders = ages.every((age) => age === "elder");
  // Elders get larger text on their card; a group only when everyone in it is one.
  if (invitedAs === "group") return { members, gender, ageGroup: elders && ages.length === seats ? "elder" : "family" };
  const grown = ages.find((age): age is Exclude<MemberAge, "child" | "elder"> => age !== "elder" && age !== "child") ?? null;
  return { members, gender, ageGroup: elders ? "elder" : grown };
}

/** One person's drawing on a round plate. Children use the teen drawing, smaller. It pops up from the plate's edge when it changes. */
export function PersonFigure({ age, gender, name, className }: { age: MemberAge | null; gender: Gender | null; name: string; className?: string }) {
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-end justify-items-center overflow-hidden rounded-full bg-primary-soft", className)}>
      <span key={`${age}-${gender}`} className={cn("block transition-transform duration-300 ease-(--ease-out) starting:translate-y-full", age === "child" ? "size-[66%]" : "size-[88%]")}>
        <AgeFigure group={age === "child" ? "teen" : (age ?? "adult")} name={name} gender={gender} className="size-full" />
      </span>
    </span>
  );
}

function GenderToggle({ value, onChange, label, className }: { value: Gender | null; onChange: (gender: Gender | null) => void; label: string; className?: string }) {
  return (
    <ToggleGroup value={value ? [value] : []} onValueChange={(next) => onChange((next[0] as Gender | undefined) ?? null)} aria-label={label} className={cn("inline-flex gap-1 rounded-md bg-sunken p-1", className)}>
      {GENDERS.map((gender) => (
        <Toggle
          key={gender}
          value={gender}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-sm px-3 text-label font-medium text-text-muted outline-none transition-colors duration-(--duration-fast) hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring data-pressed:bg-text data-pressed:text-background"
        >
          {GENDER_LABELS[gender]}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

const AGE_OPTIONS = [{ value: NOT_SAID, label: "Age" }, ...MEMBER_AGES.map((value) => ({ value, label: MEMBER_AGE_LABELS[value] }))];

/** One tap adds a person with an age and, mostly, a gender. */
const QUICK: { label: string; add: string; age: MemberAge; gender: Gender | null }[] = [
  { label: "Woman", add: "Add a woman", age: "adult", gender: "female" },
  { label: "Man", add: "Add a man", age: "adult", gender: "male" },
  { label: "Girl", add: "Add a child, a girl", age: "child", gender: "female" },
  { label: "Boy", add: "Add a child, a boy", age: "child", gender: "male" },
  { label: "Teen", add: "Add a teen", age: "teen", gender: null },
  { label: "Elder", add: "Add an elder", age: "elder", gender: null },
];

/** Who the seats are for. Everything here is optional. */
export function PeopleFields({
  drafts,
  onChange,
  invitedAs,
  displayName,
  seats,
  onSeatsChange,
  error,
}: {
  drafts: readonly PersonDraft[];
  onChange: (drafts: PersonDraft[]) => void;
  invitedAs: InvitedAs;
  displayName: string;
  seats: number;
  onSeatsChange: (seats: number) => void;
  error?: string;
}) {
  const people = shownPeople(drafts, invitedAs, displayName);

  function change(index: number, patch: Partial<PersonDraft>) {
    const next = [...drafts];
    while (next.length <= index) next.push(blank());
    next[index] = { ...next[index]!, ...patch };
    onChange(next);
  }

  if (invitedAs === "single") {
    const person = people[0]!;
    return (
      <div className="grid gap-3">
        <p className="text-label font-medium" id="age-label">
          Age and gender
        </p>
        <RadioGroup
          aria-labelledby="age-label"
          value={person.age ?? ""}
          onValueChange={(age) => change(0, { age: age as MemberAge })}
          tiles
          className="grid-cols-5 [&>label]:px-1"
          options={MEMBER_AGES.map((age) => ({ value: age, label: MEMBER_AGE_LABELS[age], leading: <PersonFigure age={age} gender={person.gender} name={displayName} className="size-11 bg-transparent" /> }))}
        />
        <GenderToggle label="Gender" value={person.gender} onChange={(gender) => change(0, { gender })} className="flex w-full" />
        {person.guessed ? <p className="text-label text-text-muted">{GENDER_LABELS[person.gender!]} is a guess from the name. Tap to change it.</p> : null}
      </div>
    );
  }

  const left = seats - people.length;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {invitedAs === "group" ? (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <NumberField label="Seats" value={seats} onValueChange={onSeatsChange} min={Math.max(1, people.length)} max={MAX_GROUP_SEATS} />
            <span className="text-label text-text-muted">seats</span>
            {error ? <p className="w-full text-label font-medium text-danger">{error}</p> : null}
          </div>
          <p className="mt-2 text-label font-medium" id="add-people">
            Who is in it? Tap once for each person.
          </p>
          <div role="group" aria-labelledby="add-people" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {QUICK.map((q) => (
              <button
                key={q.label}
                type="button"
                aria-label={q.add}
                disabled={people.length >= MAX_GROUP_SEATS}
                onClick={() => onChange([...drafts, blank({ name: "", age: q.age, gender: q.gender ?? undefined })])}
                className="flex min-h-12 items-end justify-center gap-1.5 overflow-hidden rounded-md border border-border-strong bg-surface px-1.5 text-label font-semibold transition-[background-color,transform] duration-(--duration-fast) hover:bg-sunken active:scale-[0.96] disabled:opacity-50 sm:flex-col sm:items-center sm:gap-0 sm:pt-1.5"
              >
                <PersonFigure age={q.age} gender={q.gender} name="" className="size-10 rounded-none bg-transparent" />
                <span className="self-center sm:pb-2">{q.label}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="text-label font-medium" id="the-two">
          The two of them
        </p>
      )}

      {people.length > 0 ? (
        <ul aria-label="People" className="divide-y divide-border border-y border-border">
          {people.map((person, i) => {
            const who = person.name.trim() || `Person ${i + 1}`;
            return (
              <li key={person.key} className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[2.75rem_minmax(0,1fr)_7rem_auto_auto]">
                <PersonFigure age={person.age} gender={person.gender} name={person.name} className="size-11" />
                <Input
                  aria-label={`Name of person ${i + 1}`}
                  placeholder="Name, if you like"
                  autoComplete="off"
                  maxLength={80}
                  density="compact"
                  className={invitedAs === "couple" ? "max-sm:col-span-2" : undefined}
                  value={person.name}
                  onChange={(e) => change(i, { name: e.target.value })}
                />
                <div className="col-span-2 col-start-2 row-start-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:contents">
                  <Select aria-label={`Age of ${who}`} value={person.age ?? NOT_SAID} onValueChange={(age) => change(i, { age: age === NOT_SAID ? null : (age as MemberAge) })} options={AGE_OPTIONS} className="px-3 text-label" />
                  <GenderToggle label={`Gender of ${who}`} value={person.gender} onChange={(gender) => change(i, { gender })} />
                </div>
                {invitedAs === "group" ? (
                  <Button variant="ghost" size="icon" aria-label={`Remove ${who}`} className="col-start-3 row-start-1 sm:col-start-5" onClick={() => onChange(drafts.filter((d) => d.key !== person.key))}>
                    <X className="size-5" strokeWidth={1.75} aria-hidden />
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {invitedAs === "group" && people.length > 0 ? (
        <p aria-live="polite" className="text-label text-text-muted">
          {left > 0 ? `${peopleCount(left)} still to describe. You can do it later.` : "Everyone is here."}
        </p>
      ) : null}
      {people.some((p) => p.guessed) ? <p className="text-label text-text-muted">Female or male is guessed from a name. Tap to change it.</p> : null}
    </div>
  );
}
