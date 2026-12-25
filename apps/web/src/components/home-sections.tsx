import type { Card } from "@invite-me/api/invites/card";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { Button, EmptyState } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { MailOpen, Pencil, Plus, Users } from "lucide-react";
import { type CSSProperties, useMemo } from "react";

import { ChooseAccount } from "@/components/account-choice";
import { Envelope } from "@/components/envelope";
import { ReplyLine } from "@/components/family-list";
import { useNewInvitation } from "@/components/host-shell";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { ActionBar, ActionLabel, actionStyles } from "@/components/action-bar";
import { InvitationThumb } from "@/components/invitation-thumb";
import { daysLabel, daysUntil, venueLine } from "@/components/invitation-tile";
import { HomeSkeleton } from "@/components/skeletons";
import { Tilt } from "@/components/tilt";
import { useAccount } from "@/lib/account";
import { sampleCard } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";
import { orpc } from "@/utils/orpc";

type Invitation = { id: string; card: Card };

/** Signed-in home: the next wedding and nothing else. Everything about it is one press away, on its own desk. */
export function HostHome({ name }: { name: string | null }) {
  const openNew = useNewInvitation();
  const list = useQuery(orpc.invitations.list.queryOptions());
  const account = useAccount().data;
  const next = useMemo<Invitation | undefined>(() => {
    const all = list.data ?? [];
    // The soonest wedding that hasn't happened; if all are past, the newest one.
    const soon = all.filter((i) => daysUntil(i.card.date) >= 0).sort((a, b) => a.card.date.localeCompare(b.card.date));
    return soon[0] ?? all[0];
  }, [list.data]);

  // Home is outside the signed-in layout, so it asks the question itself.
  if (account && !account.type) return <ChooseAccount />;
  if (list.isError && !list.data) {
    return <EmptyState title="We couldn't load your invitations" description="Check your connection and try again." action={<Button onClick={() => void list.refetch()}>Try again</Button>} />;
  }
  if (!list.data) return <HomeSkeleton />;
  return next ? <NextUp key={next.id} invitation={next} name={name} /> : <FirstRun onCreate={openNew} />;
}

/** The window filled with the next wedding: how long is left, whose it is, and who has answered. */
function NextUp({ invitation: { id, card }, name }: { invitation: Invitation; name: string | null }) {
  const days = daysUntil(card.date);
  const venue = venueLine(card);
  return (
    <section
      aria-labelledby="next-up"
      className="flood -mb-16 grid min-h-[calc(100svh-var(--header-h)-0.5rem)] items-center gap-x-16 gap-y-7 pb-10 max-md:-mb-[calc(6rem+env(safe-area-inset-bottom))] max-md:content-center max-md:pb-[calc(7rem+env(safe-area-inset-bottom))] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      style={{ "--field": fieldFor(card.preset, card.look) } as CSSProperties}
    >
      <Link to="/invitations/$id" params={{ id }} aria-label={`Open ${invitationTitle(card)}`} className="group block w-[min(46vw,11.5rem,23svh)] justify-self-center outline-current outline-offset-8 md:w-[min(100%,22rem,40svh)] md:justify-self-end" style={{ viewTransitionName: `card-${id}` }}>
        <Tilt>
          <InvitationThumb card={card} size="lg" className="w-full" />
        </Tilt>
      </Link>
      <div className="grid min-w-0 justify-items-center gap-6 text-center md:justify-items-start md:gap-8 md:text-left">
        <div className="grid gap-2 md:gap-3">
          <p className="text-lead font-semibold opacity-85">{name ? `Hi, ${name}` : "Hi there"}</p>
          <h1 id="next-up" className="text-balance break-words font-ceremony text-[clamp(2.5rem,6vw,5rem)] leading-[0.98] tracking-[-0.03em]">
            {invitationTitle(card)}
          </h1>
          <p className="text-lead opacity-85">
            {invitationDate(card)}
            {venue ? <span className="block">{venue}</span> : null}
          </p>
        </div>
        <p className="flex items-baseline gap-3 font-semibold">
          {days > 1 ? (
            <>
              <AnimatedNumber value={days} className="font-ceremony text-[4rem] leading-none tracking-[-0.03em] tabular-nums md:text-[5.5rem]" />
              <span className="text-lead">days to go</span>
            </>
          ) : (
            <span className="font-ceremony text-display-lg">{daysLabel(card.date)}</span>
          )}
        </p>
        <ReplyLine eventId={id} />
        <ActionBar>
          <Link to="/invitations/$id/guests" params={{ id }} className={actionStyles(true)}>
            <ActionLabel icon={Users}>Guests</ActionLabel>
          </Link>
          <Link to="/invitations/$id/overview" params={{ id }} className={actionStyles()}>
            <ActionLabel icon={MailOpen}>Overview</ActionLabel>
          </Link>
          <Link to="/invitations/$id/edit" params={{ id }} className={actionStyles()}>
            <ActionLabel icon={Pencil}>Edit card</ActionLabel>
          </Link>
        </ActionBar>
      </div>
    </section>
  );
}

/** The first run: an envelope waiting to be filled, and the one action. */
function FirstRun({ onCreate }: { onCreate: () => void }) {
  return (
    <section aria-labelledby="first-run" className="grid justify-items-center gap-8 py-6 text-center md:py-12">
      <Envelope card={sampleCard("nelum")} name="Your family" open className="mt-48 max-w-sm" />
      <div className="grid justify-items-center gap-3">
        <h2 id="first-run" className="text-balance font-ceremony text-display">
          Make your invitation
        </h2>
        <p className="max-w-[40ch] text-pretty text-text-muted">Pick a design, add your names and date, then send each family their own link.</p>
      </div>
      <Button size="lg" icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onCreate}>
        Choose a design
      </Button>
    </section>
  );
}
