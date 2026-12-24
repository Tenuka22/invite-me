import { count } from "drizzle-orm";

import type { Database } from "@invite-me/db";
import { event } from "@invite-me/db/schema/invites";

import { PRESETS, type PresetId } from "./card";

export type PopularDesigns = {
  /** Every design, the one used by most invitations first. Equal designs keep their catalogue order. */
  order: PresetId[];
  /** The design used more than any other, or null when there is no clear leader. */
  top: PresetId | null;
};

/** Ranks the designs by how many invitations use them. Returns the order only: the numbers stay private. */
export async function popularDesigns(db: Database): Promise<PopularDesigns> {
  const rows = await db.select({ preset: event.preset, uses: count() }).from(event).groupBy(event.preset);
  const uses = new Map(rows.map((row) => [row.preset, row.uses]));
  const of = (id: PresetId) => uses.get(id) ?? 0;
  const order = [...PRESETS].sort((a, b) => of(b) - of(a));
  const [first, second] = order;
  return { order, top: first && second && of(first) > of(second) ? first : null };
}
