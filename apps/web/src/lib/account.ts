import { useQuery } from "@tanstack/react-query";

import { orpc } from "@/utils/orpc";

/** Planner, bride or groom, whether they may start another wedding, and whether they run the site. */
export function useAccount({ enabled = true } = {}) {
  return useQuery({ ...orpc.account.get.queryOptions(), enabled, staleTime: Number.POSITIVE_INFINITY });
}
