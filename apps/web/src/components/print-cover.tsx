import { type Card, openingOf } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import type { CSSProperties } from "react";

import { Envelope, WORDS } from "@/components/envelope";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { THUMBS, fieldFor } from "@/presets/thumbs";
import type { GuestPartyView } from "@/presets/types";
import "./print-cover.css";

/**
 * The closed cover a guest sees, for paper: the same poster or envelope with their name, and no button. A blank one
 * has a line to write the name on. A card with no cover gets its names on the design's colour. Fills its box.
 */
export function PrintCover({ card, party, className, style }: { card: Card; party: GuestPartyView | null; className?: string; style?: CSSProperties }) {
  const opening = openingOf(card);
  const front = opening === "envelope" ? "envelope" : opening === "none" ? "names" : "poster";
  const title = invitationTitle(card);
  const locale = party?.locale === "si" ? "si" : "en";
  const guest = party?.displayName.trim() ?? "";
  const Art = THUMBS[card.preset];

  const name = (
    <p className="print-cover-name font-ceremony" style={{ "--len": Math.max(guest.length, 1) } as CSSProperties}>
      {guest || <span className="print-cover-line" />}
    </p>
  );
  const plate = <div className="print-cover-plate">{name}</div>;
  const from = <p className="print-cover-from">{WORDS[locale].from(title)}</p>;

  return (
    <div lang={locale} data-front={front} className={cn("print-cover on-field", className)} style={{ ...style, "--field": fieldFor(card.preset, card.look) } as CSSProperties}>
      <div className="print-cover-in">
        {front === "envelope" ? (
          <>
            {from}
            <div className="print-cover-envelope">
              <Envelope card={card} name="" />
              {name}
            </div>
          </>
        ) : front === "poster" ? (
          <>
            {/* Drawn, not the ready-made picture a thumbnail may use: that one is too small for paper. */}
            <div lang="en" className="print-cover-poster">
              <Art card={card} size="lg" />
            </div>
            <div className="print-cover-words">
              {from}
              {plate}
            </div>
          </>
        ) : (
          <>
            <div className="print-cover-words">
              <p className="print-cover-title font-ceremony" style={{ "--longest": Math.max(...title.split(" ").map((word) => word.length)) } as CSSProperties}>
                {title}
              </p>
              <p className="print-cover-from">{invitationDate(card)}</p>
            </div>
            {plate}
          </>
        )}
      </div>
    </div>
  );
}
