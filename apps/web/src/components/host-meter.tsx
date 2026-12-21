import { Button, EmptyState, Skeleton } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, HelpCircle, Mail, RotateCw, XCircle, type LucideIcon } from "lucide-react";

import { guestStatus, type GuestStatus } from "@/components/guest-status";
import { orpc } from "@/utils/orpc";

// Polls so the host sees RSVPs and opens without reloading. Push is not built.
export const POLL_MS = 10_000;

/** The guest parties of one invitation, polled. Same query key as the guest list, so it is one request. */
function useParties(eventId: string) {
  return useQuery({
    ...orpc.parties.list.queryOptions({ input: { eventId } }),
    refetchInterval: POLL_MS,
  });
}

function RepliesError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <EmptyState
      title={title}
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
 * Who is coming, counted in one unit: guests (seats). Coming uses the confirmed head-count; maybe
 * and can't-come use the seats of those families. Everything else is "not answered".
 * Props: `eventId`; `framed` wraps the bar in a card (the home page passes `framed={false}`).
 */
export function HostMeter({ eventId, framed = true, legend = true }: { eventId: string; framed?: boolean; legend?: boolean }) {
  // Computed from the same guest list the page already polls, so one request feeds both.
  const parties = useParties(eventId);
  if (parties.isError && !parties.data) {
    return <RepliesError title="Couldn't load replies" onRetry={() => parties.refetch()} />;
  }
  if (!parties.data) return <Skeleton className="h-40 w-full rounded-xl" />;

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
  const unanswered = total - coming - maybe - declined;

  const body =
    total === 0 ? (
      <p className="text-body text-text-muted">Add guests and their replies show up here as they come in.</p>
    ) : (
      <ReplyBar
        total={total}
        legend={legend}
        segments={[
          { label: "Coming", value: coming, fill: "bg-success" },
          { label: "Maybe", value: maybe, fill: "", stripes: true },
          { label: "Can't come", value: declined, fill: "bg-danger" },
          { label: "Not answered", value: unanswered, fill: "" },
        ]}
      />
    );
  return framed ? <div className="rounded-xl border border-border bg-surface-raised p-5 md:p-6">{body}</div> : body;
}

/** Maybe is striped so the bar never relies on colour alone. The unanswered share is the sunken track. */
const STRIPES = { backgroundImage: "repeating-linear-gradient(45deg, var(--warning) 0 4px, var(--surface-raised) 4px 7px)" };

type Segment = { label: string; value: number; fill: string; stripes?: boolean };

function ReplyBar({ total, segments, legend }: { total: number; segments: readonly Segment[]; legend: boolean }) {
  const [coming] = segments;
  const unitWord = total === 1 ? "guest" : "guests";
  const summary = [`${coming.value} of ${total} ${unitWord} coming`, ...segments.map((s) => `${s.value} ${s.label.toLowerCase()}`)].join(". ");
  return (
    <div className="grid gap-4">
      <p className="flex flex-wrap items-baseline gap-x-2 text-title text-text-muted">
        <span className="font-ceremony text-[2.5rem] leading-none tracking-[-0.03em] text-text tabular-nums">{coming.value}</span>
        <span>
          of {total} {unitWord} coming
        </span>
      </p>
      <div role="img" aria-label={`${summary}.`} className="flex h-4 overflow-hidden rounded-full bg-sunken p-0.5">
        {segments.map((s) =>
          s.value > 0 ? (
            <span
              key={s.label}
              className={cn("h-full rounded-full", s.fill)}
              style={{ width: `${(s.value / total) * 100}%`, ...(s.stripes ? STRIPES : undefined) }}
            />
          ) : null,
        )}
      </div>
      {legend ? (
      <ul className="flex flex-wrap gap-2 text-label">
        {segments.filter((s, i) => i === 0 || s.value > 0).map((s) => (
          <li key={s.label} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border px-3">
            <span className={cn("size-3 shrink-0 rounded-full", s.fill, !s.fill && "bg-sunken ring-1 ring-border-strong ring-inset")} style={s.stripes ? STRIPES : undefined} aria-hidden />
            <span className="text-text-muted">{s.label}</span>
            <span className="font-medium tabular-nums text-text">{s.value}</span>
          </li>
        ))}
      </ul>
      ) : null}
    </div>
  );
}

type Tile = { label: string; icon: LucideIcon; tone: string; statuses: readonly GuestStatus[]; confirmedOnly?: boolean };

const TILES: readonly Tile[] = [
  { label: "Coming", icon: CheckCircle2, tone: "bg-success-soft text-success", statuses: ["confirmed"], confirmedOnly: true },
  { label: "Maybe", icon: HelpCircle, tone: "bg-warning-soft text-warning", statuses: ["maybe"] },
  { label: "Can't come", icon: XCircle, tone: "bg-danger-soft text-danger", statuses: ["declined"] },
  { label: "Not answered", icon: Clock, tone: "bg-mint text-text", statuses: ["awaiting"] },
  { label: "Not opened", icon: Mail, tone: "bg-sunken text-text", statuses: ["not-opened", "not-shared"] },
];

/**
 * The five RSVP tiles for one invitation: Coming, Maybe, Can't come, Not answered, Not opened. Each
 * numeral is guests (seats), the caption counts the families. Revoked links are left out.
 * Props: `eventId` only. Shares the parties query and polling with `HostMeter`.
 */
export function StatusTiles({ eventId }: { eventId: string }) {
  const parties = useParties(eventId);
  if (parties.isError && !parties.data) {
    return <RepliesError title="Couldn't load replies" onRetry={() => parties.refetch()} />;
  }
  if (!parties.data) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-busy>
        {TILES.map((t) => (
          <Skeleton key={t.label} className="h-36 rounded-lg" />
        ))}
      </div>
    );
  }
  return (
    <ul aria-label="RSVP status" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {TILES.map((tile) => {
        const Icon = tile.icon;
        const mine = parties.data.filter((p) => tile.statuses.includes(guestStatus(p)));
        const seats = mine.reduce((sum, p) => sum + (tile.confirmedOnly ? p.confirmedSeats : p.seats), 0);
        return (
          <li key={tile.label} className={cn("flex min-h-36 flex-col justify-between gap-3 rounded-lg p-4", tile.tone)}>
            <span className="flex items-center gap-2 font-label text-label font-medium">
              <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
              {tile.label}
            </span>
            <span className="grid">
              <span className="font-ceremony text-[2.75rem] leading-none tracking-[-0.03em] tabular-nums">{seats}</span>
              <span className="text-label">{mine.length} {mine.length === 1 ? "family" : "families"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
