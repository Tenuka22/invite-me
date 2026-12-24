import type { Card } from "@invite-me/api/invites/card";
import type { ReactNode } from "react";

import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { daysLabel, daysUntil, venueLine } from "@/components/invitation-tile";

/**
 * The top of an invitation: its poster, the couple's names, date and place, and the actions. `poster`
 * wraps the artwork in a link or a button. The poster glides here from the list when the page changes.
 */
export function InvitationHeading({ card, as: Title, poster, actions }: { card: Card; as: "h1" | "h2"; poster: (art: ReactNode) => ReactNode; actions: ReactNode }) {
  const venue = venueLine(card);
  const days = daysUntil(card.date);
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex min-w-0 items-end gap-5 md:gap-8">
        {poster(<InvitationThumb card={card} size="sm" className="transition-transform duration-(--duration-slow) ease-(--ease-out) hover:-rotate-2 md:w-32" />)}
        <div className="grid min-w-0 gap-3">
          <Title className="text-balance break-words font-ceremony text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.88] tracking-[-0.025em]">{invitationTitle(card)}</Title>
          <p className="text-body font-semibold">
            {invitationDate(card)}
            {venue ? <span className="block font-medium text-text-muted">{venue}</span> : null}
            <span className="block font-medium text-text-muted">{days > 1 ? `${days} days to go` : daysLabel(card.date)}</span>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </header>
  );
}
