import type { QueryClient } from "@tanstack/react-query";

import { orpc } from "@/utils/orpc";

/**
 * Starts an invitation page's reads with the navigation (or the hover) and not after its code has loaded.
 * Nothing waits: the page shows its own skeleton, and reads started together go out as one request.
 */
export function prefetchInvitation(queryClient: QueryClient, id: string, { parties = false, partners = false } = {}) {
  void queryClient.prefetchQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  if (parties) void queryClient.prefetchQuery(orpc.parties.list.queryOptions({ input: { eventId: id } }));
  if (partners) void queryClient.prefetchQuery(orpc.partners.list.queryOptions({ input: { eventId: id } }));
}
