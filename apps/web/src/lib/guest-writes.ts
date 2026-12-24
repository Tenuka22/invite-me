import { type RsvpStatus, statusOf } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import type { QueryClient } from "@tanstack/react-query";

import { patchRow } from "@/lib/optimistic";
import { orpc } from "@/utils/orpc";

const listKey = (eventId: string) => orpc.parties.list.queryKey({ input: { eventId } });

/** Shows a change to one guest at once; the result undoes it. */
export function patchGuest(queryClient: QueryClient, eventId: string, id: string, change: Partial<PartyView> | null) {
  return patchRow<PartyView>(queryClient, listKey(eventId), id, (party) => {
    if (!change) return null;
    const next = { ...party, ...change };
    return { ...next, status: statusOf(next) };
  });
}

/** The row an answer will produce, as far as the browser can tell. */
export function answered(status: RsvpStatus, headCount: number | undefined): Partial<PartyView> {
  return { rsvp: status, rsvpBy: status === "pending" ? null : "host", confirmedSeats: status === "yes" ? (headCount ?? 0) : 0 };
}

/** Puts rows the server sent back into the list, so nothing has to be read again. */
export async function keepGuests(queryClient: QueryClient, eventId: string, saved: PartyView[]) {
  const key = listKey(eventId);
  await queryClient.cancelQueries({ queryKey: key });
  queryClient.setQueryData<PartyView[]>(key, (all) => {
    if (!all) return all;
    const byId = new Map(saved.map((party) => [party.id, party]));
    const kept = all.map((party) => byId.get(party.id) ?? party);
    return [...kept, ...saved.filter((party) => !all.some((old) => old.id === party.id))];
  });
  countsChanged(queryClient);
}

/** The invitation list counts guests and answers. */
export function countsChanged(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: orpc.invitations.list.queryKey() });
}
