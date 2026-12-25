import type { ListedInvitation } from "@invite-me/api/invites/store";
import { cn } from "@invite-me/ui/lib/utils";
import { Link, useNavigate } from "@tanstack/react-router";
import { MailOpen, MoreHorizontal, Pencil, Users } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type CSSProperties, type ReactNode, useState } from "react";

import { CardStage } from "@/components/card-stage";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { ActionBar, ActionLabel, actionStyles } from "@/components/action-bar";
import { InvitationMenu, daysLabel, repliesLine, venueLine } from "@/components/invitation-tile";
import { fieldFor } from "@/presets/thumbs";

/** The card last in front, so coming back finds the stage as it was left. */
let lastSeen: string | null = null;

/**
 * Every invitation on one stage. Swipe, drag, press a card or use the arrow keys; the window takes the colour of the
 * card in front. Pressing that card opens it. `fill` makes the stage as tall as the screen.
 */
export function InvitationStage({ invitations, top, fill }: { invitations: readonly ListedInvitation[]; top: ReactNode; fill: boolean }) {
  const navigate = useNavigate();
  const still = useReducedMotion();
  const [picked, setPicked] = useState(lastSeen);
  const at = Math.max(0, invitations.findIndex((i) => i.id === picked));
  const front = invitations[at]!;

  const { card } = front;
  const venue = venueLine(card);

  return (
    <section
      aria-label="Your invitations"
      className={cn("flood grid content-start gap-4 pb-24 transition-[--field] duration-700 md:gap-6 md:pb-28", fill && "min-h-[calc(100svh-var(--header-h)-0.5rem)] md:pb-10 max-md:pb-6")}
      style={{ "--field": fieldFor(card.preset, card.look) } as CSSProperties}
    >
      {top}
      <CardStage
        items={invitations.map((i) => ({ id: i.id, card: i.card, label: invitationTitle(i.card), transition: `card-${i.id}` }))}
        at={at}
        onShow={(index) => {
          lastSeen = invitations[index]!.id;
          setPicked(lastSeen);
        }}
        onOpen={(index) => void navigate({ to: "/invitations/$id", params: { id: invitations[index]!.id } })}
      />

      <div className="grid justify-items-center gap-5 text-center">
        <motion.div key={front.id} initial={still ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="grid gap-1.5">
          <p className="text-label font-semibold opacity-85">
            {daysLabel(card.date)}, {repliesLine(front.guests).toLowerCase()}
          </p>
          <h2 className="text-balance break-words font-ceremony text-display-lg leading-tight tracking-[-0.02em]">{invitationTitle(card)}</h2>
          <p className="opacity-85">{[invitationDate(card), venue].filter(Boolean).join(". ")}</p>
        </motion.div>
        <ActionBar>
          <Link to="/invitations/$id" params={{ id: front.id }} className={actionStyles()}>
            <ActionLabel icon={MailOpen}>Open</ActionLabel>
          </Link>
          <Link to="/invitations/$id/edit" params={{ id: front.id }} className={actionStyles()}>
            <ActionLabel icon={Pencil}>Edit card</ActionLabel>
          </Link>
          <Link to="/invitations/$id/guests" params={{ id: front.id }} className={actionStyles(true)}>
            <ActionLabel icon={Users}>Guests</ActionLabel>
          </Link>
          <InvitationMenu
            key={front.id}
            invitation={front}
            trigger={
              <button type="button" className={actionStyles()}>
                <ActionLabel icon={MoreHorizontal}>More</ActionLabel>
              </button>
            }
          />
        </ActionBar>
      </div>
    </section>
  );
}
