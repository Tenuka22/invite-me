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
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { InvitationTile, daysLabel, daysUntil, venueLine } from "@/components/invitation-tile";
import { Blob } from "@/components/joy-shapes";
import { LoopVideo, PillAction } from "@/components/landing-sections";
import { useNewInvitation } from "@/components/host-shell";
import { orpc } from "@/utils/orpc";

/** An empty paper card: a blank sheet with a few placeholder lines, so the hero shows the shape of an invitation and none of its content. */
function BlankCard({ className, lines = false }: { className: string; lines?: boolean }) {
  return (
    <div className={`absolute aspect-[9/16] rounded-md bg-[#faf7f0] shadow-overlay ${className}`}>
      {lines ? (
        <div className="grid justify-items-center gap-3 px-[18%] pt-[22%]">
          <span className="h-2 w-3/5 rounded-full bg-[#e6dfd0]" />
          <span className="h-2 w-2/5 rounded-full bg-[#e6dfd0]" />
          <span className="mt-4 h-1.5 w-4/5 rounded-full bg-[#eee8da]" />
          <span className="h-1.5 w-3/5 rounded-full bg-[#eee8da]" />
        </div>
      ) : null}
    </div>
  );
}
/** The landing hero: a rounded video panel, the headline over it, and three empty invitations rising out of its bottom edge. */
export function HomeHero() {
  return (
    <section aria-labelledby="hero-title" className="p-3 pb-0 md:p-4 md:pb-0">
      <div className="relative isolate flex min-h-[42rem] flex-col items-center overflow-hidden rounded-[2rem] px-(--gutter) pt-28 text-center text-white md:min-h-[46rem] md:rounded-[2.5rem] md:pt-36">
        <div className="absolute inset-0 -z-10">
          <LoopVideo name="hero-loop" priority className="object-[50%_62%] saturate-[1.15]" />
          <div className="absolute inset-0 bg-[#071b09]/55" />
        </div>
        <h1 id="hero-title" className="grid max-w-4xl justify-items-center [text-shadow:0_2px_28px_rgb(0_0_0/0.3)]">
          <span className="font-ceremony text-[2.25rem] font-medium italic leading-none tracking-[-0.02em] sm:text-[3.5rem]">One invitation.</span>
          <span className="mt-2 text-balance font-ceremony text-[3.25rem] leading-[0.95] tracking-[-0.04em] sm:text-[5rem] lg:text-[6rem]">A link for every family.</span>
        </h1>
        <p className="mt-6 max-w-[48ch] text-pretty text-lead text-white/90">
          Make a design your own, add each family as a guest and send them a link only they can open. See who has opened it and who is coming.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#how-title"
            className="inline-flex h-12 items-center rounded-full bg-white/95 px-6 font-label text-label font-semibold text-[#071b09] no-underline transition-colors duration-(--duration-base) hover:bg-white"
          >
            How it works
          </a>
          <PillAction to="/login" search={{ next: "/invitations/new" }}>Start an invitation</PillAction>
        </div>
        <div aria-hidden className="relative mt-12 h-44 w-full max-w-4xl md:mt-auto">
          <BlankCard className="bottom-[-16rem] left-1/2 hidden w-[12rem] -translate-x-[140%] -rotate-[8deg] sm:block" />
          <BlankCard className="bottom-[-16rem] left-1/2 hidden w-[12rem] translate-x-[40%] rotate-[8deg] sm:block" />
          <BlankCard className="inset-x-0 bottom-[-18rem] z-10 mx-auto w-[14rem] sm:w-[16rem]" lines />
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
    <div className="grid gap-6 md:gap-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="grid min-w-0 gap-0.5">
          <h1 className="text-heading font-semibold leading-tight">{name ? `Hi, ${name}` : "Hi there"}</h1>
          {summary ? <p className="text-label text-text-muted">{summary}</p> : null}
        </div>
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

/** The next wedding as a full-width mint block: its poster on a blob, the countdown, the names and the two actions. */
function NextUp({ invitation: { id, card } }: { invitation: Invitation }) {
  const title = invitationTitle(card);
  const venue = venueLine(card);
  const days = daysUntil(card.date);
  return (
    <section aria-labelledby="next-up" className="relative isolate grid gap-8 overflow-hidden rounded-xl bg-mint p-6 md:p-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-center lg:gap-14">
      <Link to="/invitations/$id" params={{ id }} aria-label={`Open ${title}`} className="relative mx-auto grid rounded-lg outline-offset-4 lg:mx-0">
        <Blob shape="circle" className="absolute left-1/2 top-1/2 aspect-square w-[118%] -translate-x-1/2 -translate-y-1/2 text-mist" />
        <InvitationThumb card={card} size="lg" className="relative -rotate-2" />
      </Link>
      <div className="grid min-w-0 gap-6">
        <p className="text-balance font-ceremony text-[4rem] leading-[0.95] tracking-[-0.03em] text-text tabular-nums md:text-[6rem]">
          {days > 1 ? (
            <>
              {days}{" "}
              <span className="align-middle font-label text-lead font-semibold tracking-normal">days to go</span>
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
    { key: "awaiting", label: "Not answered", icon: Eye, count: counts.awaiting, tile: "bg-mist", ink: "text-text", bar: "bg-mist" },
    { key: "unopened", label: "Not opened", icon: Mail, count: counts.unopened, tile: "bg-sunken", ink: "text-text", bar: "bg-stone" },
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
                <p className="font-label text-label">{label}</p>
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
    <section aria-labelledby="first-run" className="relative isolate grid gap-6 overflow-hidden rounded-xl bg-mist p-6 text-text md:p-12">
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 hidden sm:block">
        <SunBurst size={240} color="var(--ember)" rotate={8} />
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

