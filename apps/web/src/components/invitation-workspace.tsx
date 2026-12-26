import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { Button, Skeleton, buttonStyles } from "@invite-me/ui/components";
import { SPRING_LAYOUT } from "@invite-me/ui/lib/ease";
import { cn } from "@invite-me/ui/lib/utils";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ClipboardList, Eye, Home, type LucideIcon, MoreHorizontal, Pencil, Printer, RotateCw, Swords, Users } from "lucide-react";
import { motion } from "motion/react";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

import { GuestPreview } from "@/components/guest-preview";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { InvitationMenu } from "@/components/invitation-tile";
import { NotFound } from "@/components/not-found";
import { useCouple } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";
import { fieldFor } from "@/presets/thumbs";
import { orpc } from "@/utils/orpc";

const TABS = [
  { to: "/invitations/$id/guests", label: "Guests", icon: Users },
  { to: "/invitations/$id/overview", label: "Overview", icon: Home },
  { to: "/invitations/$id/arrangements", label: "Arrangements", icon: ClipboardList },
  { to: "/invitations/$id/print", label: "Print", icon: Printer },
  { to: "/invitations/$id/tag", label: "Family tag", icon: Swords },
] as const;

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
  // The game is between the two families, so it needs both names and a guest.
  const shown = TABS.filter((tab) => tab.to !== "/invitations/$id/tag" || (couple && active?.length));

  return (
    <div
      className="flood desk grid grid-cols-[minmax(0,1fr)] items-start gap-x-8 transition-[--field] duration-700 before:bottom-auto lg:grid-cols-[16.5rem_minmax(0,1fr)] xl:gap-x-10 print:block print:text-black print:before:hidden"
      style={{ "--field": card ? fieldFor(card.preset, card.look) : "var(--sunken)" } as CSSProperties}
    >
      <aside aria-label="This invitation" className="contents lg:sticky lg:top-24 lg:grid lg:gap-5 print:hidden">
        <div className="flex items-center gap-4 pt-1 lg:grid lg:justify-items-center lg:gap-3 lg:pt-3 lg:text-center print:hidden">
          <button type="button" aria-label="Preview as a guest" disabled={!card} onClick={() => setPreviewing(true)} className="group relative w-16 shrink-0 outline-current outline-offset-4 lg:w-[min(8.5rem,17svh)]" style={{ viewTransitionName: `card-${id}` }}>
            {card ? <InvitationThumb card={card} size="sm" className="w-full" /> : <Skeleton className="aspect-[9/16] w-full rounded-none" />}
            <span aria-hidden className="absolute inset-0 hidden place-items-center bg-black/35 text-white opacity-0 transition-opacity duration-(--duration-base) group-hover:opacity-100 group-focus-visible:opacity-100 lg:grid">
              <Eye className="size-7" strokeWidth={1.5} />
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-balance break-words font-ceremony text-title leading-tight">{card ? invitationTitle(card) : "\u00a0"}</p>
            <p className="mt-0.5 text-label opacity-85">{card ? invitationDate(card) : "\u00a0"}</p>
          </div>
          <span className="lg:hidden">{invitation.data ? <More invitation={{ ...invitation.data, id }} onDeleted={() => void navigate({ to: "/invitations" })} /> : null}</span>
        </div>

        {/* Beside the page on a computer, along the top of it on a phone. */}
        <nav aria-label="This invitation" className="sticky top-2 z-(--z-sticky) mt-4 rounded-xl bg-surface p-1.5 text-text shadow-raised [--text-muted:color-mix(in_oklab,var(--text)_72%,transparent)] lg:static lg:mt-0 lg:shadow-rest print:hidden">
          <ul ref={tabs} className="relative flex overflow-x-auto [scrollbar-width:none] lg:grid lg:overflow-visible">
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
            <li className="shrink-0 lg:mt-1.5 lg:border-t lg:border-border lg:pt-1.5">
              <Link to="/invitations/$id/edit" params={{ id }} className={cn(TAB, "text-text-muted hover:text-text")}>
                <TabFace icon={Pencil} label="Edit card" />
              </Link>
            </li>
            <li className="shrink-0">
              <button type="button" disabled={!card} onClick={() => setPreviewing(true)} className={cn(TAB, "text-text-muted hover:text-text")}>
                <TabFace icon={Eye} label="Preview" />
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

const TAB = "relative flex min-h-11 w-full items-center gap-3 whitespace-nowrap rounded-lg px-3.5 text-label font-semibold no-underline outline-offset-[-2px] transition-colors duration-(--duration-fast) lg:min-h-12 lg:text-body";

function TabFace({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <>
      <Icon className="relative size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="relative">{label}</span>
    </>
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

/** What a tab opens: its title on the invitation's colour, then the page on a sheet over it. */
export function WorkspacePage({ title, line, action, sheet = true, children }: { title: ReactNode; line?: ReactNode; /** The one thing people come to this page to do. */ action?: ReactNode; /** Off when the page brings its own sheets. */ sheet?: boolean; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-7">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:min-h-28">
        <div className="grid min-w-0 gap-1">
        <h1 className="text-balance font-ceremony text-display leading-tight tracking-[-0.02em] md:text-[3rem] md:leading-none">{title}</h1>
        {line ? <p className="opacity-85">{line}</p> : null}
        </div>
        {action}
      </header>
      <div className={cn("min-w-0 text-text [--text-muted:color-mix(in_oklab,var(--text)_72%,transparent)]", sheet && "rounded-xl bg-surface px-4 py-6 shadow-rest sm:px-6 md:p-8 print:p-0 print:shadow-none")}>{children}</div>
    </div>
  );
}
