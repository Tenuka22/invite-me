import type { Card } from "@invite-me/api/invites/card";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, Plus } from "lucide-react";
import { useMemo } from "react";

import { InvitationCard, invitationDate, invitationTitle } from "@/components/invitation-card";
import { StatusBadge, useSummary, venueLine } from "@/components/invitation-tile";
import { Skeleton, buttonStyles } from "@invite-me/ui/components";
import { SAMPLE_PARTY, sampleCard } from "@/presets/sample";
import { orpc } from "@/utils/orpc";

/** The landing hero: one primary action, and one framed preview of the work itself. */
export function HomeHero() {
  const card = useMemo(() => sampleCard("beira-dusk"), []);
  return (
    <section aria-labelledby="hero-title" className="grid items-center gap-10 pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:gap-16 md:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="grid max-w-xl gap-6">
        <h1 id="hero-title" className="text-balance text-[clamp(2.75rem,1.4rem+3.4vw,4.5rem)] leading-[1.02] tracking-[-0.02em]">
          One invitation, a private link for every family
        </h1>
        <p className="max-w-[60ch] text-pretty text-body text-text-muted">
          Make a design your own, add each family as a guest and send them a link only they can open. See who has opened it and who is coming. Print or save a PDF when you want paper.
        </p>
        <div>
          <a href="#designs" className={buttonStyles({ variant: "primary", size: "lg" })}>
            Pick a design
            <ArrowDown className="size-5" aria-hidden />
          </a>
        </div>
      </div>
      <div className="relative w-full">
        <span aria-hidden className="pointer-events-none absolute -inset-6 hidden rounded-full border border-[var(--ceremony)] md:block" />
        <div className="relative rounded-xl border border-border bg-surface p-5 md:p-6">
          <InvitationCard card={card} party={SAMPLE_PARTY} className="rounded-lg shadow-overlay" label="Beira Dusk preview" />
        </div>
      </div>
    </section>
  );
}

/** Your invitation in progress: the one card to pick up where you left off. */
export function ResumeInvitation() {
  const list = useQuery(orpc.invitations.list.queryOptions());
  const latest = list.data?.[0];
  return (
    <section aria-labelledby="resume-title" className="grid gap-3">
      <h2 id="resume-title" className="text-title">
        Continue where you left off
      </h2>
      {list.isPending ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : latest ? (
        <Resume id={latest.id} card={latest.card} />
      ) : null}
    </section>
  );
}

function Resume({ id, card }: { id: string; card: Card }) {
  const summary = useSummary(id);
  const venue = venueLine(card);
  return (
    <div className="grid w-full gap-5 rounded-xl border border-border bg-surface-raised p-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-6 sm:p-5">
      <div className="mx-auto w-40 shrink-0 overflow-hidden rounded-md sm:mx-0 sm:w-36">
        <InvitationCard card={card} className="rounded-md" />
      </div>
      <div className="grid min-w-0 gap-3">
        <div className="grid gap-1">
          <p className="text-title font-semibold">{invitationTitle(card)}</p>
          <p className="text-label text-text-muted">
            {invitationDate(card)}
            {venue ? ` · ${venue}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-label">
          <StatusBadge {...summary} />
          <span className="text-text-muted">{summary.loading ? "Counting replies…" : summary.total === 0 ? "No guests yet" : `${summary.replied} of ${summary.total} replied`}</span>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/invitations/$id" params={{ id }} className={buttonStyles({ variant: "primary" })}>
            Open guests
          </Link>
          <Link to="/invitations/$id/edit" params={{ id }} className={buttonStyles({ variant: "secondary" })}>
            Edit card
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Your other upcoming events, soonest first, each with its replies and days to go. The one resumed above is left out. */
export function UpcomingEvents() {
  const list = useQuery(orpc.invitations.list.queryOptions());
  if (!list.data) return null;
  const today = localDate(new Date());
  const resumedId = list.data[0]?.id;
  const upcoming = list.data
    .filter((inv) => inv.id !== resumedId && inv.card.date >= today)
    .sort((a, b) => a.card.date.localeCompare(b.card.date))
    .slice(0, 4);
  return (
    <section aria-labelledby="upcoming-title" className="grid gap-3">
      <h2 id="upcoming-title" className="text-title">
        Upcoming
      </h2>
      {upcoming.length === 0 ? (
        <p className="text-body text-text-muted">No other upcoming events. Past ones stay in Invitations.</p>
      ) : (
        <ul className="grid divide-y divide-border rounded-xl border border-border bg-surface-raised">
          {upcoming.map((inv) => (
            <UpcomingRow key={inv.id} id={inv.id} card={inv.card} today={today} />
          ))}
        </ul>
      )}
    </section>
  );
}

function UpcomingRow({ id, card, today }: { id: string; card: Card; today: string }) {
  const summary = useSummary(id);
  const venue = venueLine(card);
  const days = daysUntil(card.date, today);
  const replies = summary.loading ? "Counting replies…" : summary.total === 0 ? "No guests yet" : `${summary.replied} of ${summary.total} replied`;
  return (
    <li>
      <Link to="/invitations/$id" params={{ id }} className="flex items-center gap-4 rounded-xl px-4 py-3 transition-colors duration-(--duration-fast) hover:bg-sunken">
        <span className="grid min-w-0 flex-1 gap-1.5">
          <span className="truncate font-semibold">{invitationTitle(card)}</span>
          <span className="text-label text-text-muted">{invitationDate(card)}</span>
          {venue ? <span className="truncate text-label text-text-muted">{venue}</span> : null}
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label">
            <StatusBadge {...summary} />
            <span className="text-text-muted">{replies}</span>
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-title font-semibold tabular-nums">{days === 0 ? "Today" : days}</span>
          {days === 0 ? null : <span className="block text-label text-text-muted">{days === 1 ? "day to go" : "days to go"}</span>}
        </span>
      </Link>
    </li>
  );
}

/** Today's date as YYYY-MM-DD in the host's local time, the format card dates are stored in. */
function localDate(now: Date) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** Whole days from `today` to a YYYY-MM-DD date. Both are read as UTC so DST cannot shift the count. */
function daysUntil(date: string, today: string) {
  const [y, m, d] = date.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86_400_000);
}

/** Secondary routes for a signed-in host, kept off the one-primary home screen. */
export function QuickActions() {
  return (
    <div className="flex flex-wrap gap-3">
      <Link to="/invitations/new" className={buttonStyles({ variant: "secondary" })}>
        <Plus className="size-5" aria-hidden />
        New invitation
      </Link>
      <Link to="/invitations" className={buttonStyles({ variant: "ghost" })}>
        All invitations
      </Link>
    </div>
  );
}
