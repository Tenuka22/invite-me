import { plannerWin, tagScore } from "@invite-me/api/invites/tag-game";
import { buttonStyles } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";

import { faceImage } from "@/components/person-avatar";
import { useCouple } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";
import { orpc } from "@/utils/orpc";

/** The way into the game from an invitation: where the two sides stand, and a button to play. */
export function TagEntry({ eventId, className }: { eventId: string; className?: string }) {
  const couple = useCouple(eventId);
  const parties = useParties(eventId);
  const people = useQuery(orpc.partners.list.queryOptions({ input: { eventId } }));
  if (!couple || !parties.data?.some((p) => !p.revoked)) return null;
  const { one, two, winner, lead } = tagScore(parties.data);
  const champion = plannerWin(people.data ?? [], parties.data);
  const line = champion
    ? `${champion} wins: the two of them haven't added a guest yet.`
    : winner === null
      ? "Watch your two sides play tag as the replies come in."
      : winner === "draw"
        ? `Level, ${one} coming on each side.`
        : `${couple[winner - 1]}'s side is ahead by ${lead}, ${one} to ${two}.`;
  return (
    <section aria-labelledby="tag-entry" className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-surface p-5 shadow-rest md:p-6", className)}>
      <span aria-hidden className="flex shrink-0">
        <img src={faceImage(couple[0], 1)} alt="" className="size-12 -rotate-6" />
        <img src={faceImage(couple[1], 2)} alt="" className="-ml-2 size-12 rotate-6" />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <h2 id="tag-entry" className="font-ceremony text-title leading-snug">
          {couple[0]}'s side against {couple[1]}'s
        </h2>
        <p className="text-label text-text-muted">{line}</p>
      </div>
      <Link to="/invitations/$id/tag" params={{ id: eventId }} className={buttonStyles({ variant: "secondary" })}>
        <Play className="size-5" strokeWidth={1.75} aria-hidden /> Play tag
      </Link>
    </section>
  );
}
