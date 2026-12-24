import type { Card } from "@invite-me/api/invites/card";
import { Button, EmptyState, buttonStyles } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Pencil, Plus, Users } from "lucide-react";
import { useMemo } from "react";

import { Sheaf } from "@/components/betel";
import { FamilyList, NoReplies, ReplyCount } from "@/components/family-list";
import { useNewInvitation } from "@/components/host-shell";
import { invitationTitle } from "@/components/invitation-card";
import { InvitationHeading } from "@/components/invitation-heading";
import { InvitationTile, daysUntil } from "@/components/invitation-tile";
import { HomeSkeleton, RepliesSkeleton } from "@/components/skeletons";
import { TagEntry } from "@/components/tag-game/tag-entry";
import { useParties } from "@/lib/use-parties";
import { orpc } from "@/utils/orpc";

type Invitation = { id: string; card: Card };

const SHOWN_FAMILIES = 6;

/** Signed-in home: who is coming to the next wedding, then every other invitation. */
export function HostHome({ name }: { name: string | null }) {
  const openNew = useNewInvitation();
  const list = useQuery(orpc.invitations.list.queryOptions());
  const { next, rest } = useMemo(() => {
    const all = list.data ?? [];
    // Next up: the soonest wedding that hasn't happened; if all are past, the newest one.
    const soon = all.filter((i) => daysUntil(i.card.date) >= 0).sort((a, b) => a.card.date.localeCompare(b.card.date));
    const first: Invitation | undefined = soon[0] ?? all[0];
    return { next: first, rest: all.filter((i) => i.id !== first?.id) };
  }, [list.data]);

  return (
    <div className="grid gap-8 md:gap-10">
      <h1 className="text-title font-bold">{name ? `Hi, ${name}` : "Hi there"}</h1>
      {list.isError ? (
        <EmptyState title="We couldn't load your invitations" description="Check your connection and try again." action={<Button onClick={() => void list.refetch()}>Try again</Button>} />
      ) : !list.data ? (
        <HomeSkeleton />
      ) : !next ? (
        <FirstRun onCreate={openNew} />
      ) : (
        <>
          <NextUp invitation={next} />
          {rest.length > 0 ? (
            <section aria-labelledby="others" className="grid gap-5 pt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="others" className="text-balance font-ceremony text-[2.25rem] leading-none tracking-[-0.02em] md:text-[3rem]">
                  Your other invitations
                </h2>
                <Link to="/invitations" className={buttonStyles({ variant: "secondary" })}>
                  See all
                </Link>
              </div>
              <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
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

/** The next wedding: its poster, names and date, then its replies. */
function NextUp({ invitation: { id, card } }: { invitation: Invitation }) {
  return (
    <section aria-label={invitationTitle(card)} className="grid gap-8 md:gap-10">
      <InvitationHeading
        as="h2"
        card={card}
        poster={(art) => (
          <Link to="/invitations/$id" params={{ id }} aria-label={`Open ${invitationTitle(card)}`} className="shrink-0 outline-offset-4" style={{ viewTransitionName: `card-${id}` }}>
            {art}
          </Link>
        )}
        actions={
          <>
            <Link to="/invitations/$id/guests" params={{ id }} className={buttonStyles({ size: "lg" })}>
              <Users className="size-5" strokeWidth={1.75} aria-hidden /> Open guest list
            </Link>
            <Link to="/invitations/$id/edit" params={{ id }} className={buttonStyles({ variant: "secondary", size: "lg" })}>
              <Pencil className="size-5" strokeWidth={1.75} aria-hidden /> Edit card
            </Link>
          </>
        }
      />
      <Replies eventId={id} />
    </section>
  );
}

/** Who is coming, beside the families heard from most recently. */
function Replies({ eventId }: { eventId: string }) {
  const parties = useParties(eventId);
  const active = useMemo(
    () => (parties.data ?? []).filter((p) => !p.revoked).sort((a, b) => (b.lastOpenedAt ?? b.createdAt) - (a.lastOpenedAt ?? a.createdAt)),
    [parties.data],
  );
  if (parties.isPending) return <RepliesSkeleton />;

  const count = <ReplyCount eventId={eventId} empty={<NoReplies />} />;
  if (active.length === 0) return <div className="border-t-[3px] border-text pt-8">{count}</div>;
  return (
    <div className="grid border-t-[3px] border-text lg:grid-cols-[7fr_5fr]">
      <div className="py-8 lg:pr-14">
        {count}
        <TagEntry eventId={eventId} className="mt-8" />
      </div>
      <div className="border-border lg:border-l lg:pl-10 lg:pt-8">
        <h3 className="font-ceremony text-heading leading-tight">Families</h3>
        <FamilyList parties={active.slice(0, SHOWN_FAMILIES)} className="mt-2" />
        {active.length > SHOWN_FAMILIES ? (
          <Link to="/invitations/$id/guests" params={{ id: eventId }} className="inline-flex min-h-11 items-center font-bold underline">
            See all {active.length} families
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** The first run: an empty sheaf and the one action. */
function FirstRun({ onCreate }: { onCreate: () => void }) {
  return (
    <section aria-labelledby="first-run" className="grid items-center gap-10 border-t-[3px] border-text pt-10 lg:grid-cols-[7fr_5fr]">
      <div className="grid justify-items-start gap-6">
        <h2 id="first-run" className="max-w-[12ch] text-balance font-ceremony text-[clamp(3rem,8vw,6.5rem)] leading-[0.88] tracking-[-0.025em]">
          Who will you ask first?
        </h2>
        <p className="max-w-[44ch] text-lead">Pick a design, add your names and date, then send each family their own link.</p>
        <Button size="lg" icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onCreate}>
          Create your first invitation
        </Button>
      </div>
      <Sheaf counts={{ coming: 0, maybe: 0, declined: 0, waiting: 14 }} label="An empty sheaf of betel leaves" />
    </section>
  );
}
