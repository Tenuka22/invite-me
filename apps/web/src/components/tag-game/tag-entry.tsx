import { plannerWin, tagScore } from "@invite-me/api/invites/tag-game";
import { cn } from "@invite-me/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { faceImage } from "@/components/person-avatar";
import { TagEntrySkeleton } from "@/components/skeletons";
import { useCouple, useOccasion } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";
import { orpc } from "@/utils/orpc";

/** The way into the game from an invitation: where the two sides stand, and a button to play. */
export function TagEntry({ eventId, className }: { eventId: string; className?: string }) {
  const couple = useCouple(eventId);
  const occasion = useOccasion(eventId);
  const parties = useParties(eventId);
  const people = useQuery(orpc.partners.list.queryOptions({ input: { eventId } }));
  if (parties.isPending && occasion !== "birthday") return <TagEntrySkeleton />;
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
  const total = one + two;
  return (
    <Link to="/invitations/$id/tag" params={{ id: eventId }} aria-labelledby="tag-entry" className={cn("group grid content-between gap-6 rounded-xl bg-betel p-6 text-[#f4f8e9] no-underline md:p-8", className)}>
      <span>
        <span id="tag-entry" className="block font-ceremony text-heading leading-tight">
          {couple[0]}'s side against {couple[1]}'s
        </span>
        <span className="mt-1 block text-label opacity-85">{line}</span>
      </span>
      <span className="grid gap-3">
        {/* On hover the second face runs after the first, along the score between them. */}
        <span aria-hidden className="relative flex h-14 items-end justify-between">
          <img src={faceImage(couple[0], 1)} alt="" className="size-14 -rotate-6 transition-transform duration-700 ease-(--ease-in-out) group-hover:translate-x-6 group-hover:rotate-12" />
          <span className="mb-3 inline-flex items-center gap-1 text-label font-semibold">
            Play tag
            <ChevronRight className="size-4 transition-transform duration-(--duration-base) group-hover:translate-x-1" strokeWidth={2.25} />
          </span>
          <img src={faceImage(couple[1], 2)} alt="" className="size-14 rotate-6 transition-transform duration-700 ease-(--ease-in-out) group-hover:-translate-x-16 group-hover:-rotate-12" />
        </span>
        <span className="flex h-2.5 overflow-hidden rounded-full bg-white/15">
          <span className="bg-[#cfe08a] transition-[width] duration-700" style={{ width: `${total ? (one / total) * 100 : 50}%` }} />
          <span className="flex-1 bg-[#e3a21a]" />
        </span>
        <span className="flex justify-between text-label font-semibold tabular-nums">
          <span>{one} coming</span>
          <span>{two} coming</span>
        </span>
      </span>
    </Link>
  );
}
