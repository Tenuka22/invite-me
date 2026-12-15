import type { Card } from "@invite-me/api/invites/card";
import { Button, EmptyState, Skeleton, buttonStyles } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Eye, HelpCircle, Mail, Pencil, Plus, RotateCw, Users, XCircle } from "lucide-react";
import { useMemo } from "react";
import { SunBurst } from "trazo-stickers";

import { guestStatus } from "@/components/guest-status";
import { POLL_MS } from "@/components/host-meter";
import { InvitationCard, invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { InvitationTile, daysLabel, daysUntil, venueLine } from "@/components/invitation-tile";
import { Blob } from "@/components/joy-shapes";
import { PillAction } from "@/components/landing-sections";
import { useNewInvitation } from "@/components/host-shell";
import { SAMPLE_PARTY, sampleCard } from "@/presets/sample";
import { orpc } from "@/utils/orpc";

/** The landing hero: a violet colour field, one huge serif line, and the invitation rising out of the bottom edge on colour blobs. */
export function HomeHero() {
  const [beira, sanni, ceylon] = useMemo(() => [sampleCard("beira-dusk"), sampleCard("sanni-tiles"), sampleCard("ceylon-block-print")], []);
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-primary text-primary-foreground">
      <div className="mx-auto grid w-full max-w-4xl justify-items-center gap-7 px-(--gutter) pt-28 text-center md:pt-32">
        <h1 id="hero-title" className="text-balance font-ceremony text-[3.5rem] leading-[0.95] tracking-[-0.03em] sm:text-[4.75rem] lg:text-[5.75rem]">
          One invitation. A link for every family.
        </h1>
        <p className="max-w-[52ch] text-pretty text-lead text-primary-foreground/85">
          Make a design your own, add each family as a guest and send them a link only they can open. See who has opened it and who is coming.
        </p>
        <PillAction href="#designs" tone="cream">
          See the designs
        </PillAction>
      </div>
      <div className="relative mx-auto mt-10 h-[20rem] w-full max-w-4xl sm:h-[24rem]">
        <Blob shape="circle" className="absolute left-1/2 top-6 h-[26rem] w-[26rem] -translate-x-1/2 text-lilac sm:h-[32rem] sm:w-[32rem]" />
        <Blob shape="cloud" className="absolute -left-6 bottom-0 hidden h-56 w-56 text-sky sm:block" />
        <Blob shape="pear" className="absolute -right-4 bottom-4 hidden h-56 w-56 text-coral sm:block" />
        <InvitationThumb card={ceylon} size="lg" className="absolute bottom-[-6rem] left-1/2 hidden w-[12rem] -translate-x-[135%] -rotate-[8deg] shadow-overlay ring-0 sm:block" />
        <InvitationThumb card={sanni} size="lg" className="absolute bottom-[-6rem] left-1/2 hidden w-[12rem] translate-x-[35%] rotate-[8deg] shadow-overlay ring-0 sm:block" />
        <div className="absolute inset-x-0 bottom-[-3rem] z-10 mx-auto w-[13rem] sm:bottom-[-4.5rem] sm:w-[16rem]">
          <InvitationCard card={beira} party={SAMPLE_PARTY} className="shadow-overlay" label="Beira Dusk preview" />
        </div>
      </div>
    </section>
  );
}

type Invitation = { id: string; card: Card };

/** Tailwind classes for an at-a-glance chip. */
const CHIP = "inline-flex items-baseline gap-2 rounded-full bg-sunken px-4 py-2 text-label text-text-muted";

/** Signed-in home: the next wedding up front with its countdown and replies, then every other invitation. */
export function HostHome({ name }: { name: string | null }) {
  const openNew = useNewInvitation();
  const list = useQuery(orpc.invitations.list.queryOptions());
  const { next, rest, upcoming } = useMemo(() => {
    const all = list.data ?? [];
    // Next up: the soonest wedding that hasn't happened; if all are past, the newest one.
    const soon = all.filter((i) => daysUntil(i.card.date) >= 0).sort((a, b) => a.card.date.localeCompare(b.card.date));
    const first: Invitation | undefined = soon[0] ?? all[0];
    return { next: first, rest: all.filter((i) => i.id !== first?.id), upcoming: soon.length };
  }, [list.data]);

  const count = list.data?.length ?? 0;
  const summary = !list.data ? undefined : next ? `Next up: ${invitationTitle(next.card)}, ${daysLabel(next.card.date).toLowerCase()}.` : "Let's make your first invitation.";

  return (
    <div className="grid gap-10 md:gap-12">
      <header className="grid gap-4">
        <h1 className="font-ceremony text-[2.75rem] leading-[0.98] tracking-[-0.03em] text-balance md:text-[4.5rem]">{name ? `Welcome back, ${name}` : "Welcome back"}</h1>
        {summary ? <p className="text-lead text-text-muted">{summary}</p> : null}
        {count > 0 ? (
          <ul aria-label="At a glance" className="flex flex-wrap gap-2">
            <li className={CHIP}>
              <span className="font-ceremony text-heading text-text tabular-nums">{count}</span>
              {count === 1 ? "invitation" : "invitations"}
            </li>
            <li className={CHIP}>
              <span className="font-ceremony text-heading text-text tabular-nums">{upcoming}</span>
              upcoming
            </li>
          </ul>
        ) : null}
      </header>
      {list.isError ? (
        <EmptyState title="We couldn't load your invitations" description="Check your connection and try again." action={<Button onClick={() => void list.refetch()}>Try again</Button>} />
      ) : !list.data ? (
        <HomeSkeleton />
      ) : !next ? (
        <FirstRun onCreate={openNew} />
      ) : (
        <>
          <NextUp invitation={next} />
          <RsvpBoard eventId={next.id} />
          {rest.length > 0 ? (
            <section aria-labelledby="others" className="grid gap-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="others" className="font-ceremony text-[2rem] leading-tight tracking-[-0.02em] text-balance md:text-[2.5rem]">
                  Your other invitations
                </h2>
                <Link to="/invitations" className={buttonStyles({ variant: "secondary" })}>
                  See all
                </Link>
              </div>
              <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {rest.slice(0, 6).map((inv) => (
                  <InvitationTile key={inv.id} invitation={inv} />
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

/** The next wedding as a full-width lilac block: its poster on a blob, the countdown, the names and the two actions. */
function NextUp({ invitation: { id, card } }: { invitation: Invitation }) {
  const title = invitationTitle(card);
  const venue = venueLine(card);
  const days = daysUntil(card.date);
  return (
    <section aria-labelledby="next-up" className="relative isolate grid gap-8 overflow-hidden rounded-xl bg-lilac p-6 md:p-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-center lg:gap-14">
      <Link to="/invitations/$id" params={{ id }} aria-label={`Open ${title}`} className="relative mx-auto grid rounded-lg outline-offset-4 lg:mx-0">
        <Blob shape="circle" className="absolute left-1/2 top-1/2 aspect-square w-[118%] -translate-x-1/2 -translate-y-1/2 text-sun" />
        <InvitationThumb card={card} size="lg" className="relative -rotate-2" />
      </Link>
      <div className="grid min-w-0 gap-6">
        <p className="text-balance font-ceremony text-[4rem] leading-[0.95] tracking-[-0.03em] text-text tabular-nums md:text-[6rem]">
          {days > 1 ? (
            <>
              {days}{" "}
              <span className="align-middle font-label text-label uppercase tracking-wide">days to go</span>
            </>
          ) : (
            daysLabel(card.date)
          )}
        </p>
        <div className="grid gap-2">
          <h2 id="next-up" className="text-balance font-ceremony text-[2.5rem] leading-[1] tracking-[-0.03em] text-text md:text-[3.5rem]">
            {title}
          </h2>
          <p className="text-lead text-text">{invitationDate(card)}</p>
          {venue ? <p className="text-body text-text">{venue}</p> : null}
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/invitations/$id/guests" params={{ id }} className={buttonStyles({ variant: "primary", size: "lg" })}>
            <Users className="size-5" strokeWidth={1.75} aria-hidden /> Guests
          </Link>
          <Link to="/invitations/$id/edit" params={{ id }} className={buttonStyles({ variant: "secondary", size: "lg" })}>
            <Pencil className="size-5" strokeWidth={1.75} aria-hidden /> Edit card
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Who is coming to the next wedding: a stacked bar and one coloured tile per answer. Polled like the guest list. */
function RsvpBoard({ eventId }: { eventId: string }) {
  const parties = useQuery({ ...orpc.parties.list.queryOptions({ input: { eventId } }), refetchInterval: POLL_MS });
  // Same counting as the guest meter: coming uses the confirmed head-count, the rest use the seats of each family.
  const counts = useMemo(() => {
    const c = { coming: 0, maybe: 0, declined: 0, awaiting: 0, unopened: 0 };
    for (const party of parties.data ?? []) {
      if (party.revoked) continue;
      switch (guestStatus(party)) {
        case "confirmed":
          c.coming += party.confirmedSeats;
          break;
        case "maybe":
          c.maybe += party.seats;
          break;
        case "declined":
          c.declined += party.seats;
          break;
        case "awaiting":
          c.awaiting += party.seats;
          break;
        case "not-opened":
        case "not-shared":
          c.unopened += party.seats;
          break;
      }
    }
    return c;
  }, [parties.data]);

  if (parties.isError && !parties.data) {
    return (
      <EmptyState
        title="Couldn't load replies"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" icon={<RotateCw className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => void parties.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }
  if (!parties.data) return <Skeleton className="h-48 w-full rounded-xl" />;

  const total = counts.coming + counts.maybe + counts.declined + counts.awaiting + counts.unopened;
  const tiles = [
    { key: "coming", label: "Coming", icon: CheckCircle2, count: counts.coming, tile: "bg-success-soft", ink: "text-success", bar: "bg-success" },
    { key: "maybe", label: "Maybe", icon: HelpCircle, count: counts.maybe, tile: "bg-warning-soft", ink: "text-warning", bar: "bg-warning" },
    { key: "declined", label: "Can't come", icon: XCircle, count: counts.declined, tile: "bg-danger-soft", ink: "text-danger", bar: "bg-danger" },
    { key: "awaiting", label: "Not answered", icon: Eye, count: counts.awaiting, tile: "bg-sun", ink: "text-text", bar: "bg-sun" },
    { key: "unopened", label: "Not opened", icon: Mail, count: counts.unopened, tile: "bg-sky", ink: "text-text", bar: "bg-sky" },
  ];

  return (
    <section aria-labelledby="rsvp" className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="rsvp" className="text-balance font-ceremony text-[2rem] leading-tight tracking-[-0.02em] md:text-[2.5rem]">
          Who is coming
        </h2>
        {total > 0 ? <p className="text-label text-text-muted">{total} guests on the list</p> : null}
      </div>
      {total === 0 ? (
        <div className="grid justify-items-start gap-4 rounded-xl bg-sunken p-6">
          <p className="text-body text-text-muted">Add guests and their replies show up here as they come in.</p>
          <Link to="/invitations/$id/guests" params={{ id: eventId }} className={buttonStyles({ variant: "secondary" })}>
            <Users className="size-5" strokeWidth={1.75} aria-hidden /> Add guests
          </Link>
        </div>
      ) : (
        <>
          <div
            role="img"
            aria-label={tiles.map((t) => `${t.count} ${t.label.toLowerCase()}`).join(", ")}
            className="flex h-4 overflow-hidden rounded-full bg-sunken"
          >
            {tiles.map((t) =>
              t.count > 0 ? <span key={t.key} className={cn("h-full", t.bar)} style={{ width: `${(t.count / total) * 100}%` }} /> : null,
            )}
          </div>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {tiles.map(({ key, label, icon: Icon, count, tile, ink }) => (
              <li key={key} className={cn("grid gap-3 rounded-xl p-4 text-text md:p-5", tile)}>
                <Icon className={cn("size-6", ink)} strokeWidth={1.75} aria-hidden />
                <p className="font-ceremony text-[2.75rem] leading-none tabular-nums md:text-[3.25rem]">{count}</p>
                <p className="font-label text-label uppercase tracking-wide">{label}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** The first run: nothing yet, one big sun-yellow block with a sticker and the one action. */
function FirstRun({ onCreate }: { onCreate: () => void }) {
  return (
    <section aria-labelledby="first-run" className="relative isolate grid gap-6 overflow-hidden rounded-xl bg-sun p-6 text-text md:p-12">
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 hidden sm:block">
        <SunBurst size={240} color="var(--tomato)" rotate={8} />
      </div>
      <h2 id="first-run" className="relative max-w-[16ch] text-balance font-ceremony text-[2.75rem] leading-[0.98] tracking-[-0.03em] md:text-[4.5rem]">
        No invitations yet.
      </h2>
      <p className="relative max-w-[52ch] text-lead">Pick a design, add your names and date, then send each family their own link.</p>
      <div className="relative">
        <Button size="lg" icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onCreate}>
          Create your first invitation
        </Button>
      </div>
    </section>
  );
}

/** Stands in for the home while the invitations load: the feature block and the replies. */
function HomeSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading your invitations" className="grid gap-10">
      <Skeleton className="h-[28rem] w-full rounded-xl md:h-[24rem]" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

