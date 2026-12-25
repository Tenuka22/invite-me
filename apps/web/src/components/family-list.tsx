import type { PartyView } from "@invite-me/api/invites/store";
import { Button, EmptyState } from "@invite-me/ui/components";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { cn } from "@invite-me/ui/lib/utils";
import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";

import { Leaf, type LeafCounts, type LeafState, Sheaf, Sprig } from "@/components/betel";
import { relativeTime } from "@/components/guest-row";
import { STATUS, guestStatus } from "@/components/guest-status";
import { ReplyCountSkeleton } from "@/components/skeletons";
import { NONE, partyLeaves } from "@/lib/party-leaves";
import { useParties } from "@/lib/use-parties";

/** Past this many seats a leaf per seat is too small to read, so the sheaf shows a leaf per family. */
const SEAT_LEAVES_MAX = 100;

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
export function ReplyCount({ eventId, empty, only }: { eventId: string; empty: ReactNode; /** Picks out the leaves of one answer. */ only?: LeafState | null }) {
  const list = useParties(eventId);
  if (list.isError && !list.data) return <RepliesError onRetry={() => void list.refetch()} />;
  if (!list.data) return <ReplyCountSkeleton />;
  const parties = list.data.filter((p) => !p.revoked);
  if (parties.length === 0) return empty;

  const seats = add(parties.map(partyLeaves));
  const total = seats.coming + seats.maybe + seats.declined + seats.waiting;
  const perFamily = total > SEAT_LEAVES_MAX;
  const words = `${seats.coming} of ${total} seats coming, ${seats.maybe} maybe, ${seats.declined} can't come, ${seats.waiting} no reply`;
  return (
    <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] md:gap-10">
      <div className="grid content-start gap-4 max-md:order-last max-md:justify-items-center max-md:text-center">
        <p className="flex items-baseline gap-2.5">
          <AnimatedNumber value={seats.coming} className="font-ceremony text-[3.5rem] leading-none tracking-[-0.03em]" />
          <span className="text-lead text-text-muted">
            of {total} {total === 1 ? "seat" : "seats"} coming
          </span>
        </p>
        {seats.coming === total ? (
          <p className="text-body">Everyone you invited is coming.</p>
        ) : (
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-label font-semibold max-md:justify-center">
            {KEY.filter((k) => seats[k.state] > 0).map((k) => (
              <li key={k.state} className="inline-flex items-center gap-1.5">
                <Leaf state={k.state} className="h-6 w-5 text-border-strong" />
                {seats[k.state]} {k.label}
              </li>
            ))}
          </ul>
        )}
        {perFamily ? <p className="text-label text-text-muted">One leaf for each family</p> : null}
      </div>
      <Sheaf counts={perFamily ? familyLeaves(parties) : seats} only={only} label={words} className="mx-auto max-w-[19rem] text-border-strong md:max-w-none" />
    </div>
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
          <li key={party.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 py-3 sm:gap-4">
            <Sprig counts={partyLeaves(party)} className="w-full text-border-strong" />
            <div className="min-w-0">
              <p className="break-words font-semibold leading-snug">{party.displayName}</p>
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
