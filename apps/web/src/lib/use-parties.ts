import { useQuery } from "@tanstack/react-query";

import { orpc } from "@/utils/orpc";

/**
 * Polls so the host sees replies and opens without reloading. Push is not built. The interval stops while
 * the tab is hidden; each poll is a billed request and reads every guest row.
 */
const POLL_MS = 30_000;

/** The guest list of one invitation, polled. Every caller shares one query, so it is one request. */
export function useParties(eventId: string) {
  return useQuery({ ...orpc.parties.list.queryOptions({ input: { eventId } }), refetchInterval: POLL_MS });
}
