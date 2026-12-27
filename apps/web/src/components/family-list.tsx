import type { PartyView } from "@invite-me/api/invites/store";
import { Button, EmptyState } from "@invite-me/ui/components";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { cn } from "@invite-me/ui/lib/utils";
import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";

import { Leaf, type LeafCounts, type LeafState, Sheaf } from "@/components/betel";
import { relativeTime } from "@/components/guest-row";
import { STATUS, guestStatus } from "@/components/guest-status";
import { ReplyCountSkeleton, ReplyLineSkeleton } from "@/components/skeletons";
import { NONE, partyLeaves } from "@/lib/party-leaves";
import { useParties } from "@/lib/use-parties";

/** Past this many seats a leaf per seat is too small to read, so the sheaf shows a leaf per family. */
const SEAT_LEAVES_MAX = 100;

export function add(all: readonly LeafCounts[]): LeafCounts {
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
export function ReplyCount({ eventId, empty, only, stacked = false, lifted, onLift, onPick }: { /** The family whose leaves are raised, and what to do when the pointer meets one. */ lifted?: string | null; onLift?: (id: string | null) => void; onPick?: (id: string) => void; eventId: string; empty: ReactNode; /** Picks out the leaves of one answer. */ only?: LeafState | null; /** The sheaf above the count at every size, for a narrow column. */ stacked?: boolean }) {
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
    <div className={cn("grid items-center", stacked ? "gap-6" : "grid-cols-[minmax(0,1fr)_minmax(0,10rem)] gap-x-4 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] md:gap-10")}>
      <div className={cn("grid content-start gap-4", stacked && "order-last justify-items-start")}>
        <p className={cn("flex gap-x-2.5", stacked ? "items-baseline" : "max-md:flex-col md:items-baseline")}>
          <AnimatedNumber value={seats.coming} className="font-ceremony text-[3.5rem] leading-none tracking-[-0.03em]" />
          <span className="text-lead text-text-muted">
            of {total} {total === 1 ? "seat" : "seats"} coming
          </span>
        </p>
        {seats.coming === total ? (
          <p className="text-body">Everyone you invited is coming.</p>
        ) : (
          <ul className={cn("flex flex-wrap gap-x-5 gap-y-1 text-label font-semibold")}>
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
      <Sheaf
        counts={perFamily ? familyLeaves(parties) : seats}
        owners={onLift ? parties.map((p) => ({ id: p.id, counts: perFamily ? familyLeaves([p]) : partyLeaves(p) })) : undefined}
        lifted={lifted}
        onLift={onLift}
        onPick={onPick}
        only={only} label={words} className={cn("mx-auto max-h-72 md:max-h-96", stacked && "max-w-[27rem]")} />
    </div>
  );
}

/** The answers in one line, each a leaf and a number, for a place with room for nothing more. */
export function ReplyLine({ eventId }: { eventId: string }) {
  const parties = useParties(eventId).data?.filter((p) => !p.revoked);
  if (!parties) return <ReplyLineSkeleton />;
  if (parties.length === 0) return <p className="min-h-9 text-lead">Nobody is invited yet.</p>;
  const seats = add(parties.map(partyLeaves));
  return (
    <ul className="flex min-h-9 flex-wrap justify-center gap-x-6 gap-y-1 text-lead font-semibold md:justify-start">
      <li className="inline-flex items-center gap-2">
        <Leaf state="coming" className="h-8 w-6" />
        <span>
          <AnimatedNumber value={seats.coming} startOnView={false} className="tabular-nums" /> of {seats.coming + seats.maybe + seats.declined + seats.waiting} coming
        </span>
      </li>
      {KEY.filter((k) => seats[k.state] > 0).map((k) => (
        <li key={k.state} className="inline-flex items-center gap-2">
          <Leaf state={k.state} className="h-8 w-6" />
          <span>
            <AnimatedNumber value={seats[k.state]} startOnView={false} className="tabular-nums" /> {k.label}
          </span>
        </li>
      ))}
    </ul>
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

/**
 * Families as rows that answer to the hand of betel beside them: pointing at one raises its leaves, pressing it
 * records an answer. `action` stands at the end of the row.
 */
export function FamilyList({ parties, lifted, onLift, onPick, action, className }: { parties: readonly PartyView[]; lifted: string | null; onLift: (id: string | null) => void; onPick: (id: string) => void; action?: (party: PartyView) => ReactNode; className?: string }) {
  return (
    <ul className={cn("-mx-3 grid", className)} onPointerLeave={() => onLift(null)}>
      {parties.map((party) => {
        const status = STATUS[guestStatus(party)];
        const coming = party.rsvp === "yes" && party.confirmedSeats < party.seats ? `${party.confirmedSeats} of ${party.seats} coming` : status.label;
        return (
          <li key={party.id} className={cn("flex items-center gap-2 rounded-lg pr-2 transition-colors duration-(--duration-fast)", lifted === party.id && "bg-sunken")} onPointerEnter={() => onLift(party.id)}>
            <button type="button" aria-haspopup="dialog" onClick={() => onPick(party.id)} onFocus={() => onLift(party.id)} onBlur={() => onLift(null)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 text-left">
              <Leaf state={status.leaf ?? "waiting"} className="h-11 w-8 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold leading-snug">{party.displayName}</span>
                <span className="text-label text-text-muted">
                  {coming}, {party.seats} {party.seats === 1 ? "seat" : "seats"}
                  {party.lastOpenedAt ? `, opened ${relativeTime(party.lastOpenedAt)}` : null}
                </span>
              </span>
            </button>
            {action?.(party)}
          </li>
        );
      })}
    </ul>
  );
}
