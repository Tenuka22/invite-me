import { Button, Card, EmptyState, Meter, Skeleton } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";

import { orpc } from "@/utils/orpc";

// Polls so the host sees RSVPs and opens without reloading. Push is not built.
export const POLL_MS = 10_000;

/**
 * Who is coming, counted in one unit: guests (seats). Coming uses the confirmed head-count; maybe
 * and can't-come use the seats of those families. Everything else is "not answered".
 */
export function HostMeter({ eventId, framed = true }: { eventId: string; framed?: boolean }) {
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
          <Button variant="secondary" icon={<RotateCw className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => parties.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }
  if (!parties.data) return <Skeleton className="h-32 w-full rounded-lg" />;

  let total = 0;
  let coming = 0;
  let maybe = 0;
  let declined = 0;
  for (const party of parties.data) {
    if (party.revoked) continue;
    total += party.seats;
    coming += party.confirmedSeats;
    if (party.rsvp === "maybe") maybe += party.seats;
    if (party.rsvp === "no") declined += party.seats;
  }

  const body =
    total === 0 ? (
      <p className="text-body text-text-muted">Add guests and their replies show up here as they come in.</p>
    ) : (
      <Meter
        label="coming"
        total={total}
        unit={{ one: "guest", other: "guests" }}
        segments={[
          { label: "coming", value: coming, tone: "success" },
          { label: "maybe", value: maybe, tone: "warning" },
          { label: "can't come", value: declined, tone: "neutral" },
        ]}
      />
    );
  return framed ? <Card>{body}</Card> : body;
}
