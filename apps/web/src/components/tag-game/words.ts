import type { TagScore } from "@invite-me/api/invites/tag-game";

import { peopleCount } from "@/lib/guest-labels";

/** The result as a headline, with the sides named by the couple's names. */
export function resultLine({ winner, lead }: TagScore, names: readonly [string, string]): string {
  if (winner === null) return "Nobody is coming yet";
  return winner === "draw" ? "It's a draw" : `${names[winner - 1]} wins by ${lead}`;
}

/** The result as a message for the family. */
export function shareText(score: TagScore, names: readonly [string, string], title: string): string {
  const counts = `${names[0]} has ${peopleCount(score.one)} coming and ${names[1]} has ${score.two}.`;
  const verdict = score.winner === "draw" || score.winner === null ? "It's a draw." : `${names[score.winner - 1]} is ahead by ${score.lead}.`;
  return `${title}, the game of tag so far: ${counts} ${verdict}`;
}
