import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { Button, buttonStyles } from "@invite-me/ui/components";
import { SPRING_LAYOUT } from "@invite-me/ui/lib/ease";
import { cn } from "@invite-me/ui/lib/utils";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, MoreHorizontal, RotateCw } from "lucide-react";
import { motion } from "motion/react";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

import { GuestPreview } from "@/components/guest-preview";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { InvitationMenu } from "@/components/invitation-tile";
import { NotFound } from "@/components/not-found";
import { BlankCard, WorkspaceNames } from "@/components/skeletons";
import { DESK, DESK_CARD, DESK_CARD_WIDTH, DESK_NAV, DESK_SIDE, DESK_TABS, DESK_TOOLS, EDIT_TAB, PREVIEW_TAB, TAB, TABS, TabFace } from "@/components/workspace-frame";
import { useCouple } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";
import { fieldFor } from "@/presets/thumbs";
import { orpc } from "@/utils/orpc";

/**
 * One invitation's desk. Its card, its colour and its tabs stay where they are; only the page beside them changes.
 * The numbers on the tabs move as guests are added and answers come in.
 */
export function InvitationWorkspace({ id, children }: { id: string; children: ReactNode }) {
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  const parties = useParties(id).data;
  const couple = useCouple(id);
  const navigate = useNavigate();
  const path = useLocation({ select: (l) => l.pathname.replace(/\/$/, "") });
  const [previewing, setPreviewing] = useState(false);
  const queryClient = useQueryClient();
  const keep = useMutation(
    orpc.invitations.save.mutationOptions({
      onSuccess: (saved) => {
        queryClient.setQueryData(orpc.invitations.get.queryKey({ input: { id } }), saved);
        void queryClient.invalidateQueries({ queryKey: orpc.invitations.list.queryKey() });
        toast.success("Your invitation opens this way now");
      },
      onError: (error) => toast.error("Couldn't change how it opens", { description: error.message }),
    }),
  );
  const tabs = useRef<HTMLUListElement>(null);

  // On a phone the tabs scroll sideways, so the open one is brought into view.
  useEffect(() => {
    const list = tabs.current;
    const open = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && open) list.scrollBy({ left: open.getBoundingClientRect().left - list.getBoundingClientRect().left - (list.clientWidth - open.offsetWidth) / 2, behavior: "smooth" });
    // The tag tab arrives with the couple, and the numbers with the guests.
  }, [path, Boolean(couple), Boolean(parties)]);

  if (invitation.isError && !invitation.data) {
    if ("code" in invitation.error && invitation.error.code === "NOT_FOUND") return <NotFound inline title="We can't find that invitation" description="It may have been deleted, or the link is wrong." />;
    return (
      <div className="grid justify-items-center gap-4 py-20 text-center">
        <h1 className="font-ceremony text-heading">Couldn't load this invitation</h1>
        <p className="text-text-muted">Check your connection and try again.</p>
        <Button variant="secondary" icon={<RotateCw className="size-5" aria-hidden />} onClick={() => void invitation.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const card = invitation.data?.card;
  const active = parties?.filter((p) => !p.revoked);
  const counts: Partial<Record<(typeof TABS)[number]["to"], number>> = active
    ? { "/invitations/$id/guests": active.length, "/invitations/$id/arrangements": active.reduce((sum, p) => sum + (p.rsvp === "yes" ? p.confirmedSeats : 0), 0) }
    : {};
  // The game is between the two families, so it needs both names and a guest. Its tab keeps its place until they are known.
  const shown = TABS.filter((tab) => tab.to !== "/invitations/$id/tag" || !card || !active || (couple && active.length > 0));

  return (
    <div
      className={DESK}
      style={{ "--field": card ? fieldFor(card.preset, card.look) : "var(--sunken)" } as CSSProperties}
    >
      <aside aria-label="This invitation" className={DESK_SIDE}>
        <div className={DESK_CARD}>
          <button type="button" aria-label="Preview as a guest" disabled={!card} onClick={() => setPreviewing(true)} className={cn("group relative outline-current outline-offset-4", DESK_CARD_WIDTH)} style={{ viewTransitionName: `card-${id}` }}>
            {card ? <InvitationThumb card={card} size="sm" className="w-full" /> : <BlankCard className="paper-sm w-full" />}
            <span aria-hidden className="absolute inset-0 hidden place-items-center bg-black/35 text-white opacity-0 transition-opacity duration-(--duration-base) group-hover:opacity-100 group-focus-visible:opacity-100 lg:grid">
              <Eye className="size-7" strokeWidth={1.5} />
            </span>
          </button>
          <WorkspaceNames title={card ? invitationTitle(card) : null} date={card ? invitationDate(card) : null} />
          <span className="lg:hidden">{invitation.data ? <More invitation={{ ...invitation.data, id }} onDeleted={() => void navigate({ to: "/invitations" })} /> : null}</span>
        </div>

        {/* Beside the page on a computer, along the top of it on a phone. */}
        <nav aria-label="This invitation" className={DESK_NAV}>
          <ul ref={tabs} className={DESK_TABS}>
            {shown.map(({ to, label, icon }) => {
              const here = path === to.replace("$id", id);
              return (
                <li key={to} className="shrink-0">
                  <Link to={to} params={{ id }} activeOptions={{ exact: true }} resetScroll={false} aria-current={here ? "page" : undefined} className={cn(TAB, here ? "text-[#12392a]" : "text-text-muted hover:text-text")}>
                    {here ? <motion.span layoutId="workspace-tab" transition={SPRING_LAYOUT} aria-hidden className="absolute inset-0 rounded-lg bg-young" /> : null}
                    <TabFace icon={icon} label={label} />
                    {counts[to] ? <AnimatedNumber value={counts[to]} startOnView={false} className="relative ml-auto text-label tabular-nums opacity-80" /> : null}
                  </Link>
                </li>
              );
            })}
            <li className={DESK_TOOLS}>
              <Link to="/invitations/$id/edit" params={{ id }} className={cn(TAB, "text-text-muted hover:text-text")}>
                <TabFace {...EDIT_TAB} />
              </Link>
            </li>
            <li className="shrink-0">
              <button type="button" disabled={!card} onClick={() => setPreviewing(true)} className={cn(TAB, "text-text-muted hover:text-text")}>
                <TabFace {...PREVIEW_TAB} />
              </button>
            </li>
          </ul>
        </nav>
        <div className="hidden items-center justify-between rounded-xl bg-surface p-1.5 text-text shadow-rest [--text-muted:color-mix(in_oklab,var(--text)_72%,transparent)] lg:flex print:hidden">
          <Link to="/invitations" className={buttonStyles({ variant: "ghost", className: "px-3 text-text-muted hover:text-text" })}>
            <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden /> All invitations
          </Link>
          {invitation.data ? <More invitation={{ ...invitation.data, id }} onDeleted={() => void navigate({ to: "/invitations" })} /> : null}
        </div>
      </aside>

      {/* A new page slides in a little; the rest of the desk does not move. */}
      <div key={path} className="min-w-0 pt-5 transition-[opacity,translate] duration-(--duration-slow) ease-(--ease-out) starting:translate-y-3 starting:opacity-0 lg:pt-3">
        {children}
      </div>
      {card ? <GuestPreview eventId={id} card={card} open={previewing} onOpenChange={setPreviewing} onKeep={(opening) => keep.mutate({ id, card: { ...card, opening }, rev: invitation.data?.rev })} /> : null}
    </div>
  );
}

function More({ invitation, onDeleted }: { invitation: Parameters<typeof InvitationMenu>[0]["invitation"]; onDeleted: () => void }) {
  return (
    <InvitationMenu
      invitation={invitation}
      onDeleted={onDeleted}
      trigger={
        <button type="button" aria-label="More actions" className="grid size-11 place-items-center rounded-full outline-current hover:bg-current/10">
          <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      }
    />
  );
}
