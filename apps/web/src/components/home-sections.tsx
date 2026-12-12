import type { PresetId } from "@invite-me/api/invites/card";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown, Pencil, Users } from "lucide-react";
import { useMemo } from "react";

import { InvitationCard, invitationDate, invitationTitle } from "@/components/invitation-card";
import { StatusBadge, useSummary, venueLine } from "@/components/invitation-tile";
import { Skeleton, buttonStyles } from "@/components/ui";
import { PRESETS } from "@/presets";
import { SAMPLE_PARTY, sampleCard } from "@/presets/sample";
import { orpc } from "@/utils/orpc";

const FAN: PresetId[] = ["beira-dusk", "traditional-golden-caller", "ceylon-block-print"];

/** Three real designs fanned like cards in a hand: what a visitor is about to make. */
function DesignFan() {
  const cards = useMemo(() => FAN.filter((id) => id in PRESETS).map((id) => ({ id, card: sampleCard(id) })), []);
  const place = ["-translate-x-[92%] -rotate-[7deg]", "z-10 -translate-x-1/2 translate-y-3", "-translate-x-[8%] rotate-[7deg]"];
  return (
    <div className="relative mx-auto h-[19.5rem] w-full max-w-md sm:h-[25rem]" aria-hidden>
      {cards.map(({ id, card }, i) => (
        <div key={id} className={`absolute left-1/2 top-0 w-[9.5rem] origin-bottom sm:w-[12.5rem] ${place[i]}`}>
          <InvitationCard card={card} party={SAMPLE_PARTY} className="rounded-2xl shadow-overlay" label={`${PRESETS[id].name} preview`} />
        </div>
      ))}
    </div>
  );
}

/** What a visitor sees first: the promise, one action, and the work itself. */
export function HomeHero() {
  return (
    <section aria-labelledby="hero-title" className="grid items-center gap-8 pb-10 pt-2 md:grid-cols-[1.1fr_1fr] md:gap-10 md:pb-14 md:pt-6">
      <div className="grid gap-5">
        <h1 id="hero-title" className="max-w-[14ch] text-balance font-display text-[2.5rem] font-[450] leading-[1.05] tracking-tight md:text-[3.5rem]">
          Your invites, all together
        </h1>
        <p className="max-w-[46ch] text-pretty text-body text-text-muted">
          Pick a design, add your guests, and send every family its own link. See who opened it and who is coming.
        </p>
        <div>
          <a href="#designs" className={buttonStyles({ variant: "primary", size: "lg" })}>
            Pick a design
            <ArrowDown className="size-5" aria-hidden />
          </a>
        </div>
      </div>
      <DesignFan />
    </section>
  );
}

/** Signed-in hosts land back on their latest invitation: the next step is one tap away. */
export function ResumeInvitation() {
  const list = useQuery(orpc.invitations.list.queryOptions());
  const latest = list.data?.[0];
  if (list.isPending) return <Skeleton className="h-52 w-full rounded-3xl" />;
  if (!latest) return null;
  return <Resume invitation={latest} />;
}

function Resume({ invitation }: { invitation: { id: string; card: Parameters<typeof invitationTitle>[0] } }) {
  const { id, card } = invitation;
  const summary = useSummary(id);
  const title = invitationTitle(card);
  const venue = venueLine(card);
  return (
    <section aria-labelledby="resume-title" className="grid gap-4">
      <h2 id="resume-title" className="text-section">
        Continue where you left off
      </h2>
      <div className="grid max-w-3xl grid-cols-[6.5rem_1fr] items-center gap-4 rounded-3xl border border-border bg-surface-raised p-3 sm:grid-cols-[9rem_1fr] sm:gap-6 sm:p-4">
        <Link to="/invitations/$id" params={{ id }} aria-label={`Open ${title}`} className="block overflow-hidden rounded-2xl outline-offset-4">
          <InvitationCard card={card} className="rounded-2xl" />
        </Link>
        <div className="grid min-w-0 gap-3">
          <div className="grid gap-1">
            <p className="font-display text-section font-[450]">{title}</p>
            <p className="text-label text-text-muted">
              {invitationDate(card)}
              {venue ? ` · ${venue}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-label">
            <StatusBadge {...summary} />
            <span className="flex items-center gap-1.5 text-text-muted">
              <Users className="size-4 shrink-0" aria-hidden />
              {summary.loading ? "Counting replies…" : summary.total === 0 ? "No guests yet" : `${summary.replied} of ${summary.total} replied`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/invitations/$id" params={{ id }} className={buttonStyles({ variant: "primary" })}>
              {summary.total === 0 && !summary.loading ? "Add guests" : "Open guests"}
            </Link>
            <Link to="/invitations/$id/edit" params={{ id }} className={buttonStyles({ variant: "secondary" })}>
              <Pencil className="size-5" aria-hidden />
              Edit card
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
