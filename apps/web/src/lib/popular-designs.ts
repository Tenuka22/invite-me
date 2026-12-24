import { PRESETS, type PresetId } from "@invite-me/api/invites/card";
import { queryOptions } from "@tanstack/react-query";

import { client } from "@/utils/orpc";

type Popular = { order: readonly PresetId[]; top: PresetId | null };

/** The catalogue order: shown until the ranking arrives, and when it can't be reached. */
export const CATALOGUE: Popular = { order: PRESETS, top: null };

/** The designs, most chosen first. The ranking is a nicety, so a failure falls back instead of raising an error. */
export const popularDesignsQuery = queryOptions({
  queryKey: ["popular-designs"],
  queryFn: (): Promise<Popular> => client.popularDesigns().catch(() => CATALOGUE),
  staleTime: 5 * 60_000,
});
