import type { Card } from "@invite-me/api/invites/card";
import type { ReactNode } from "react";

import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { daysLabel, venueLine } from "@/components/invitation-tile";
import { fieldFor } from "@/presets/thumbs";

/**
 * The top of an invitation: its card standing large on a colour from its own design, then the couple's names, when
 * and where, and the actions. `poster` wraps the artwork in a link or a button. The poster glides here from the
 * list when the page changes.
 */
export function InvitationHeading({ card, as: Title, poster, actions }: { card: Card; as: "h1" | "h2"; poster: (art: ReactNode) => ReactNode; actions: ReactNode }) {
  const venue = venueLine(card);
  return (
    <header className="grid items-center gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12">
      <div className="grid place-items-center rounded-xl px-6 py-7 shadow-rest md:py-12" style={{ background: `linear-gradient(160deg, color-mix(in oklab, ${fieldFor(card.preset, card.look)} 90%, white), ${fieldFor(card.preset, card.look)} 70%)` }}>
        {poster(<InvitationThumb card={card} size="md" className="w-[min(42vw,11rem)] md:w-60 xl:w-64" />)}
      </div>
      <div className="grid min-w-0 justify-items-center gap-5 text-center md:justify-items-start md:text-left">
        <div className="grid gap-2">
          <p className="text-label font-semibold text-text-muted">{daysLabel(card.date)}</p>
          <Title className="text-balance break-words font-ceremony text-display-lg tracking-[-0.02em] md:text-[3rem] md:leading-[1.05]">{invitationTitle(card)}</Title>
          <p className="text-body text-text-muted">
            {invitationDate(card)}
            {venue ? <span className="block">{venue}</span> : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 max-md:justify-center">{actions}</div>
      </div>
    </header>
  );
}
