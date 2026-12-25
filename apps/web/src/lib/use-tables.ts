import type { Table } from "@invite-me/api/invites/seating";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

import { patchGuest } from "@/lib/guest-writes";
import { toast } from "@invite-me/ui/components/toast";
import { orpc } from "@/utils/orpc";
import type { PartyView } from "@invite-me/api/invites/store";

const tablesKey = (eventId: string) => orpc.tables.list.queryKey({ input: { eventId } });
const partiesKey = (eventId: string) => orpc.parties.list.queryKey({ input: { eventId } });

export type Move = { id: string; label: string | null };

export function useTables(eventId: string) {
  return useQuery(orpc.tables.list.queryOptions({ input: { eventId } }));
}

/**
 * Keeps the whole table plan in one place. Saves apply at once; the server's answer replaces them only when no
 * newer save has started, so a quick run of stepper presses does not flicker back to older numbers.
 */
export function useSaveTables(eventId: string) {
  const queryClient = useQueryClient();
  const save = useMutation(orpc.tables.save.mutationOptions());
  const latest = useRef(0);

  return async (tables: Table[]) => {
    const seq = ++latest.current;
    const key = tablesKey(eventId);
    await queryClient.cancelQueries({ queryKey: key });
    const before = queryClient.getQueryData<Table[]>(key);
    queryClient.setQueryData(key, tables);
    try {
      const saved = await save.mutateAsync({ eventId, tables });
      if (seq === latest.current) queryClient.setQueryData(key, saved);
      void queryClient.invalidateQueries({ queryKey: partiesKey(eventId) });
      return true;
    } catch (error) {
      if (seq === latest.current) queryClient.setQueryData(key, before);
      toast.error("Couldn't save the tables", { description: error instanceof Error ? error.message : undefined });
      return false;
    }
  };
}

/**
 * Moves families to tables (or off them). The guest list shows the move at once; the result is the moves that
 * put things back, so an Undo is the same call again. Returns null when the server refused.
 */
export function useMoveGuests(eventId: string) {
  const queryClient = useQueryClient();
  const seat = useMutation(orpc.tables.seat.mutationOptions());

  const move = async (moves: Move[]): Promise<Move[] | null> => {
    const parties = queryClient.getQueryData<PartyView[]>(partiesKey(eventId)) ?? [];
    const before = moves.map(({ id }) => ({ id, label: parties.find((p) => p.id === id)?.seatLabel ?? null }));
    await Promise.all(moves.map(({ id, label }) => patchGuest(queryClient, eventId, id, { seatLabel: label })));
    const byLabel = new Map<string | null, string[]>();
    for (const { id, label } of moves) byLabel.set(label, [...(byLabel.get(label) ?? []), id]);
    try {
      await Promise.all([...byLabel].map(([label, partyIds]) => seat.mutateAsync({ eventId, partyIds, label })));
    } catch (error) {
      toast.error("Couldn't move them", { description: error instanceof Error ? error.message : undefined });
      await move(before);
      return null;
    } finally {
      void queryClient.invalidateQueries({ queryKey: partiesKey(eventId) });
      void queryClient.invalidateQueries({ queryKey: tablesKey(eventId) });
    }
    return before;
  };
  return move;
}

