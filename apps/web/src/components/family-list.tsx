import type { PartyView } from "@invite-me/api/invites/store";
import { Button, EmptyState } from "@invite-me/ui/components";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { cn } from "@invite-me/ui/lib/utils";
import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";

import { Leaf, type LeafCounts, type LeafState, Sheaf, Sprig } from "@/components/betel";
import { relativeTime } from "@/components/guest-row";
import { STATUS, guestStatus } from "@/components/guest-status";
import { PeopleGroup } from "@/components/person-avatar";
import { ReplyCountSkeleton } from "@/components/skeletons";
import { useParties } from "@/lib/use-parties";

/** Past this many seats a leaf per seat is too small to read, so the sheaf shows a leaf per family. */
const SEAT_LEAVES_MAX = 100;

const NONE: LeafCounts = { coming: 0, maybe: 0, declined: 0, waiting: 0 };

/** Seats of one family by answer. A family can come with fewer people than invited; the empty seats count as not coming. */
export function partyLeaves(party: PartyView): LeafCounts {
  const leaf = STATUS[guestStatus(party)].leaf;
  if (!leaf) return NONE;
  if (leaf === "coming") return { ...NONE, coming: party.confirmedSeats, declined: Math.max(0, party.seats - party.confirmedSeats) };
  return { ...NONE, [leaf]: party.seats };
}

function add(all: readonly LeafCounts[]): LeafCounts {
  const sum = { ...NONE };
  for (const one of all) for (const state of Object.keys(sum) as LeafState[]) sum[state] += one[state];
  return sum;
}

/** One leaf per family, by its answer. */
function familyLeaves(parties: readonly PartyView[]): LeafCounts {
  return add(parties.map((party) => ({ ...NONE, [STATUS[guestStatus(party)].leaf!]: 1 })));
}

const KEY: { state: LeafState; label: string }[] = [
  { state: "maybe", label: "maybe" },
  { state: "declined", label: "can't come" },
  { state: "waiting", label: "no reply" },
];

/**
 * The replies to one invitation: "24 of 40 seats coming", the other answers and the sheaf. The one
 * reply count in the app, so no two screens can disagree. The sheaf stands next to the number from
 * tablets up, and only answers somebody gave are listed. `empty` stands in until there is a guest.
 */
export function ReplyCount({ eventId, empty }: { eventId: string; empty: ReactNode }) {
  const list = useParties(eventId);
  if (list.isError && !list.data) return <RepliesError onRetry={() => void list.refetch()} />;
  if (!list.data) return <ReplyCountSkeleton />;
  const parties = list.data.filter((p) => !p.revoked);
  if (parties.length === 0) return empty;

  const seats = add(parties.map(partyLeaves));
  const total = seats.coming + seats.maybe + seats.declined + seats.waiting;
  const perFamily = total > SEAT_LEAVES_MAX;
  const words = `${seats.coming} of ${total} seats coming, ${seats.maybe} maybe, ${seats.declined} can't come, ${seats.waiting} no reply`;
  const coming = parties.filter((p) => guestStatus(p) === "confirmed").map((p) => p.displayName);
  return (
    <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] md:gap-12">
      <div className="grid content-start gap-5">
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-lead font-bold">
          <AnimatedNumber value={seats.coming} className="font-ceremony text-[clamp(6rem,13vw,11rem)] leading-[0.76] tracking-[-0.04em]" />
          of {total} {total === 1 ? "seat" : "seats"} coming
        </p>
        {seats.coming === total ? (
          <p className="text-body font-semibold">Everyone you invited is coming.</p>
        ) : (
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-body font-semibold">
            {KEY.filter((k) => seats[k.state] > 0).map((k) => (
              <li key={k.state} className="inline-flex items-center gap-2">
                <Leaf state={k.state} className="h-7 w-6" />
                {seats[k.state]} {k.label}
              </li>
            ))}
          </ul>
        )}
        {coming.length > 1 ? <PeopleGroup names={coming} size={44} max={7} /> : null}
      </div>
      <div>
        <Sheaf counts={perFamily ? familyLeaves(parties) : seats} label={words} className="mx-auto max-w-2xl" />
        {perFamily ? <p className="mt-2 text-center text-label text-text-muted">One leaf for each family</p> : null}
      </div>
    </div>
  );
}

/** The same count as `ReplyCount` as a row of figures, for the guest list: it looks the same with one family or two hundred. */
export function ReplyStrip({ eventId }: { eventId: string }) {
  const list = useParties(eventId);
  if (!list.data) return null;
  const parties = list.data.filter((p) => !p.revoked);
  if (parties.length === 0) return null;
  const seats = add(parties.map(partyLeaves));
  return (
    <dl aria-label="Seats by answer" className="grid grid-cols-2 gap-px bg-border md:grid-cols-4">
      {[{ state: "coming" as const, label: "coming" }, ...KEY].map((k) => (
        <div key={k.state} className={cn("flex items-center justify-between gap-3 p-4 md:p-6", k.state === "coming" ? "bg-young" : "bg-sunken")}>
          <div className="flex flex-col-reverse gap-1">
            <dt className="text-body font-bold">{k.state === "waiting" ? "No reply" : k.state === "declined" ? "Can't come" : k.state === "maybe" ? "Maybe" : "Coming"}</dt>
            <dd className="font-ceremony text-[clamp(2.75rem,5vw,4.5rem)] leading-[0.85] tabular-nums">
              <AnimatedNumber value={seats[k.state]} />
            </dd>
          </div>
          <Leaf state={k.state} className="h-14 w-12 md:h-20 md:w-16" />
        </div>
      ))}
    </dl>
  );
}

function RepliesError({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      title="Couldn't load replies"
      description="Check your connection and try again."
      action={
        <Button variant="secondary" icon={<RotateCw className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onRetry}>
          Retry
        </Button>
      }
    />
  );
}

/** Before the first guest: an empty sheaf and what will fill it. */
export function NoReplies({ children }: { children?: ReactNode }) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-[7fr_5fr]">
      <Sheaf counts={{ ...NONE, waiting: 14 }} label="An empty sheaf of betel leaves" className="mx-auto max-w-md" />
      <div className="grid justify-items-start gap-3">
        <h3 className="font-ceremony text-display leading-none">No guests yet</h3>
        <p className="max-w-[40ch] text-body text-text-muted">Add your first family. Every seat you offer becomes a leaf, and it turns green when they say yes.</p>
        {children}
      </div>
    </div>
  );
}

/** Families as ruled rows: their sprig, name, seats and answer. `action` replaces the answer on the right. */
export function FamilyList({ parties, action, className }: { parties: readonly PartyView[]; action?: (party: PartyView) => ReactNode; className?: string }) {
  return (
    <ul className={cn("divide-y divide-border", className)}>
      {parties.map((party) => {
        const status = STATUS[guestStatus(party)].label;
        const seats = `${party.seats} ${party.seats === 1 ? "seat" : "seats"}`;
        return (
          <li key={party.id} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 py-3 sm:gap-4">
            <Sprig counts={partyLeaves(party)} className="w-full" />
            <div className="min-w-0">
              <p className="break-words font-ceremony text-title leading-tight">{party.displayName}</p>
              <p className="text-label text-text-muted">
                {action ? `${status}, ${seats}` : seats}
                {party.lastOpenedAt && !action ? `, opened ${relativeTime(party.lastOpenedAt)}` : null}
              </p>
            </div>
            {action ? action(party) : <p className="max-w-[9ch] text-right text-label font-bold">{status}</p>}
          </li>
        );
      })}
    </ul>
  );
}
