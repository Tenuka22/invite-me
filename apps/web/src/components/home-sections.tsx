import type { Card } from "@invite-me/api/invites/card";
import { Button, EmptyState, PageHeader, Skeleton, buttonStyles } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Pencil, Plus, Users } from "lucide-react";
import { useMemo } from "react";

import { HostMeter } from "@/components/host-meter";
import { InvitationCard, invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { Blob } from "@/components/joy-shapes";
import { PillAction } from "@/components/landing-sections";
import { InvitationTile, daysLabel, daysUntil, venueLine } from "@/components/invitation-tile";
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

/** Signed-in home: the next wedding up front with its replies, then every other invitation. */
export function HostHome({ name }: { name: string | null }) {
  const openNew = useNewInvitation();
  const list = useQuery(orpc.invitations.list.queryOptions());
  const { next, rest } = useMemo(() => {
    const all = list.data ?? [];
    // Next up: the soonest wedding that hasn't happened; if all are past, the newest one.
    const upcoming = all.filter((i) => daysUntil(i.card.date) >= 0).sort((a, b) => a.card.date.localeCompare(b.card.date));
    const first: Invitation | undefined = upcoming[0] ?? all[0];
    return { next: first, rest: all.filter((i) => i.id !== first?.id) };
  }, [list.data]);

  const greeting = name ? `Welcome back, ${name}` : "Welcome back";
  const summary = list.data
    ? list.data.length === 0
      ? "Let's make your first invitation."
      : `${list.data.length} ${list.data.length === 1 ? "invitation" : "invitations"}${next ? ` · next is ${invitationTitle(next.card)}, ${daysLabel(next.card.date).toLowerCase()}` : ""}`
    : undefined;

  return (
    <div className="grid gap-8 md:gap-10">
      <PageHeader title={greeting} description={summary} className="mb-0" />
      {list.isError ? (
        <EmptyState title="We couldn't load your invitations" description="Check your connection and try again." action={<Button onClick={() => void list.refetch()}>Try again</Button>} />
      ) : !list.data ? (
        <Skeleton className="h-72 w-full rounded-lg" />
      ) : !next ? (
        <EmptyState
          moonstone
          title="No invitations yet"
          description="Pick a design, add your names and date, then send each family their own link."
          action={
            <Button size="lg" icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={openNew}>
              Create an invitation
            </Button>
          }
        />
      ) : (
        <>
          <NextUp invitation={next} />
          {rest.length > 0 ? (
            <section aria-labelledby="others" className="grid gap-4">
              <div className="flex items-end justify-between gap-3">
                <h2 id="others" className="text-title font-semibold">
                  Your other invitations
                </h2>
                <Link to="/invitations" className={buttonStyles({ variant: "link", className: "text-label" })}>
                  See all
                </Link>
              </div>
              <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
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

/** The one invitation that matters most right now: its card, its countdown, who is coming. */
function NextUp({ invitation: { id, card } }: { invitation: Invitation }) {
  const venue = venueLine(card);
  const days = daysUntil(card.date);
  return (
    <section aria-labelledby="next-up" className="grid gap-6 rounded-xl border border-border bg-surface p-4 md:grid-cols-[auto_minmax(0,1fr)] md:p-6 xl:grid-cols-[auto_minmax(0,1fr)_minmax(18rem,22rem)] xl:gap-8">
      <Link to="/invitations/$id" params={{ id }} aria-label={`Open ${invitationTitle(card)}`} className="justify-self-center rounded-md md:row-span-2 md:justify-self-start xl:row-span-1">
        <InvitationThumb card={card} size="md" className="md:w-44" />
      </Link>
      <div className="grid min-w-0 content-center gap-5">
        <div className="grid gap-2">
          <h2 id="next-up" className="font-ceremony text-display font-medium">
            {invitationTitle(card)}
          </h2>
          <p className="text-lead text-text-muted">{invitationDate(card)}</p>
          {venue ? <p className="text-text-muted">{venue}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/invitations/$id" params={{ id }} className={buttonStyles({ variant: "primary" })}>
            <Users className="size-5" strokeWidth={1.75} aria-hidden /> Guests
          </Link>
          <Link to="/invitations/$id/edit" params={{ id }} className={buttonStyles({ variant: "secondary" })}>
            <Pencil className="size-5" strokeWidth={1.75} aria-hidden /> Edit card
          </Link>
        </div>
      </div>
      <div className="grid content-center gap-5 rounded-lg bg-sunken p-5 md:col-start-2 xl:col-start-auto">
        <p className="flex items-baseline gap-2">
          <span className="font-ceremony text-display-lg font-medium tabular-nums text-ceremony-text">{days > 1 ? days : daysLabel(card.date)}</span>
          {days > 1 ? <span className="text-text-muted">days to go</span> : null}
        </p>
        <HostMeter eventId={id} framed={false} />
      </div>
    </section>
  );
}

