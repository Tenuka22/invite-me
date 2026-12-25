import type { Card } from "@invite-me/api/invites/card";
import { Button, EmptyState, buttonStyles } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Pencil, Plus, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { Envelope } from "@/components/envelope";
import { useNewInvitation } from "@/components/host-shell";
import { invitationTitle } from "@/components/invitation-card";
import { InvitationHeading } from "@/components/invitation-heading";
import { InvitationTile, daysUntil } from "@/components/invitation-tile";
import { ChooseAccount } from "@/components/account-choice";
import { PartnerDialog } from "@/components/partner-dialog";
import { ReplyBoard } from "@/components/reply-board";
import { HomeSkeleton } from "@/components/skeletons";
import { TagEntry } from "@/components/tag-game/tag-entry";
import { TogetherPanel } from "@/components/together-panel";
import { useAccount } from "@/lib/account";
import { sampleCard } from "@/presets/sample";
import { orpc } from "@/utils/orpc";

type Invitation = { id: string; card: Card };

/** Signed-in home: who is coming to the next wedding, then every other invitation. */
export function HostHome({ name }: { name: string | null }) {
  const openNew = useNewInvitation();
  const list = useQuery(orpc.invitations.list.queryOptions());
  const account = useAccount().data;
  const planner = account?.type === "planner";
  const { next, rest } = useMemo(() => {
    const all = list.data ?? [];
    // Next up: the soonest wedding that hasn't happened; if all are past, the newest one.
    const soon = all.filter((i) => daysUntil(i.card.date) >= 0).sort((a, b) => a.card.date.localeCompare(b.card.date));
    const first: Invitation | undefined = soon[0] ?? all[0];
    return { next: first, rest: all.filter((i) => i.id !== first?.id) };
  }, [list.data]);

  // Home is outside the signed-in layout, so it asks the question itself.
  if (account && !account.type) return <ChooseAccount />;

  return (
    <div className="grid gap-8 md:gap-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="font-ceremony text-heading">{name ? `Hi, ${name}` : "Hi there"}</h1>
        {next ? (
          <p className="text-label text-text-muted">
            {planner ? `${rest.length + 1} ${rest.length === 0 ? "wedding" : "weddings"} you're planning. Next up:` : "Your wedding, at a glance."}
          </p>
        ) : null}
      </div>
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
                <h2 id="others" className="font-ceremony text-heading">
                  Your other invitations
                </h2>
                <Link to="/invitations" className={buttonStyles({ variant: "secondary" })}>
                  See all
                </Link>
              </div>
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
  const [sharing, setSharing] = useState(false);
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
      <ReplyBoard eventId={id} />
      <div className="grid gap-x-12 md:has-[>:nth-child(2)]:grid-cols-2">
        <TogetherPanel eventId={id} onInvite={() => setSharing(true)} />
        <TagEntry eventId={id} />
      </div>
      <PartnerDialog eventId={id} title={invitationTitle(card)} open={sharing} onOpenChange={setSharing} />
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
