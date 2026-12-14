import type { PartyView } from "@invite-me/api/invites/store";
import { computeMeter } from "@invite-me/api/invites/meter";
import { cn } from "@invite-me/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";

import { guestStatus, STATUS, StatusHelp, type GuestStatus } from "@/components/guest-status";
import { Button, EmptyState, Skeleton } from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";

// Polls so the host sees RSVPs and opens without reloading. Push is not built.
export const POLL_MS = 10_000;

/** Segments of the bar, in reading order. Every one is also named and counted in the legend. */
const SEGMENTS: { status: GuestStatus; fill: string }[] = [
  { status: "confirmed", fill: "bg-success" },
  { status: "maybe", fill: "bg-warning" },
  { status: "declined", fill: "bg-danger" },
  { status: "awaiting", fill: "bg-primary-soft ring-1 ring-inset ring-primary" },
  { status: "not-opened", fill: "bg-border-strong" },
  { status: "not-shared", fill: "bg-border" },
];

function countByStatus(parties: readonly PartyView[]) {
  const counts: Partial<Record<GuestStatus, number>> = {};
  for (const party of parties) {
    if (party.revoked) continue;
    const status = guestStatus(party);
    counts[status] = (counts[status] ?? 0) + 1;
  }
  return counts;
}

/**
 * The headline ("2 of 6 seats confirmed") and where every active guest stands: a segmented bar with
 * a legend that names and counts each segment, so no meaning depends on colour.
 */
export function HostMeter({ eventId }: { eventId: string }) {
  // Computed from the same guest list the page already polls, so one request feeds both.
  const parties = useQuery({
    ...orpc.parties.list.queryOptions({ input: { eventId } }),
    refetchInterval: POLL_MS,
  });
  if (parties.isError && !parties.data) {
    return (
      <EmptyState
        title="Couldn't load replies"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" icon={<RotateCw className="size-5" aria-hidden />} onClick={() => parties.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }
  if (!parties.data) return <Skeleton className="h-36 w-full rounded-lg" />;

  const m = computeMeter(parties.data);
  const counts = countByStatus(parties.data);
  const guests = SEGMENTS.reduce((sum, s) => sum + (counts[s.status] ?? 0), 0);

  return (
    <section aria-label="Replies" className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:p-5">
      <p className="font-sans text-title tabular-nums">
        {m.confirmedSeats} <span className="text-text-muted">of</span> {m.allottedSeats} {m.allottedSeats === 1 ? "seat" : "seats"} confirmed
      </p>

      {guests > 0 ? (
        <>
          <p className="-mb-2 text-label text-text-muted">Invitations by reply, not seats</p>
          <div
            role="img"
            aria-label={`Invitations by reply: ${SEGMENTS.filter((s) => counts[s.status]).map((s) => `${counts[s.status]} ${STATUS[s.status].label}`).join(", ")}`}
            className="flex h-2.5 gap-px overflow-hidden rounded-sm bg-sunken"
          >
            {SEGMENTS.filter((s) => counts[s.status]).map((s) => (
              <span key={s.status} className={cn("h-full min-w-1", s.fill)} style={{ flexGrow: counts[s.status] }} />
            ))}
          </div>
          <ul className="grid grid-cols-1 gap-x-4 min-[24rem]:grid-cols-2 gap-y-2 sm:grid-cols-3">
            {SEGMENTS.map(({ status, fill }) => {
              const { label, icon: Icon } = STATUS[status];
              const n = counts[status] ?? 0;
              return (
                <li key={status} className={cn("flex min-w-0 items-center gap-2 text-label", n === 0 && "text-text-muted")}>
                  <span aria-hidden className={cn("size-2.5 shrink-0 rounded-sm", fill)} />
                  <Icon className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden />
                  <span className="min-w-0">{label}</span>
                  <span className="ml-auto font-medium tabular-nums">{n}</span>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-label text-text-muted">
          {m.allottedSeats === 0 ? "Add guests to start tracking replies." : `${guests} ${guests === 1 ? "guest" : "guests"} · updates on its own as guests reply.`}
        </p>
        <StatusHelp />
      </div>
    </section>
  );
}
