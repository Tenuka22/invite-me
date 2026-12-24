import type { Card } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";

import { PRESETS } from "@/presets";
import { thumbNames, type ThumbSize } from "@/presets/thumb-text";
import { THUMBS } from "@/presets/thumbs";

const WIDTH: Record<ThumbSize, string> = { sm: "w-24", md: "w-40", lg: "w-60" };

const LIFT: Record<ThumbSize, string> = { sm: "paper-sm", md: "paper-md", lg: "" };

/**
 * A static 9:16 poster of an invitation: the preset's art with the names and date. No iframe, no
 * motion; sized by width, so the art scales with the container. It lies on the page as a piece of card.
 */
export function InvitationThumb({ card, size = "md", className }: { card: Card; size?: ThumbSize; className?: string }) {
  const Art = THUMBS[card.preset];
  const { name1, name2 } = thumbNames(card);
  return (
    <div
      role="img"
      lang="en"
      aria-label={`Invitation for ${name1} and ${name2}, ${PRESETS[card.preset].name} design`}
      className={cn("paper @container aspect-[9/16] overflow-hidden", WIDTH[size], LIFT[size], className)}
    >
      <Art card={card} size={size} />
    </div>
  );
}
