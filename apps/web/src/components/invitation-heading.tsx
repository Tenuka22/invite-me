import type { Card } from "@invite-me/api/invites/card";
import type { ReactNode } from "react";

import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { daysUntil, venueLine } from "@/components/invitation-tile";
import { PRESETS } from "@/presets";
import { fieldFor } from "@/presets/thumbs";

/**
 * The top of an invitation: its card standing large on a colour from its own design, beside the couple's
 * names, the countdown, date and place, and the actions. `poster` wraps the artwork in a link or a button.
 * The poster glides here from the list when the page changes.
 */
export function InvitationHeading({ card, as: Title, poster, actions }: { card: Card; as: "h1" | "h2"; poster: (art: ReactNode) => ReactNode; actions: ReactNode }) {
  const venue = venueLine(card);
  const days = daysUntil(card.date);
  return (
    <header className="grid border-y-[3px] border-text md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="grid place-items-center px-6 py-8 md:py-12" style={{ background: fieldFor(card.preset, card.look) }}>
        {poster(<InvitationThumb card={card} size="md" className="w-44 transition-transform duration-(--duration-slow) ease-(--ease-out) hover:-rotate-2 md:w-56 xl:w-64" />)}
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-6 py-8 md:pl-10 lg:pl-14">
        <Title className="text-balance break-words font-ceremony text-[clamp(2.75rem,6vw,6rem)] leading-[0.88] tracking-[-0.025em]">{invitationTitle(card)}</Title>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-border py-4">
          <p className="flex items-baseline gap-3">
            <span className="font-ceremony text-[clamp(3.5rem,7vw,5.5rem)] leading-[0.8] tabular-nums">{Math.abs(days)}</span>
            <span className="text-body font-bold">{Math.abs(days) === 1 ? "day" : "days"} {days < 0 ? "ago" : "to go"}</span>
          </p>
          <p className="min-w-0 text-body font-semibold">
            {invitationDate(card)}
            {venue ? <span className="block font-medium text-text-muted">{venue}</span> : null}
            <span className="block font-medium text-text-muted">{PRESETS[card.preset].name} design</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
    </header>
  );
}
