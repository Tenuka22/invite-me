import type { Hall } from "@invite-me/api/invites/hall";
import { labelKey } from "@invite-me/api/invites/seating";
import type { PartyView } from "@invite-me/api/invites/store";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { orpc } from "@/utils/orpc";

const tablesOf = (hall: Hall) => hall.tables;

export function useTables(eventId: string) {
  return useQuery(orpc.tables.hall.queryOptions({ input: { eventId }, select: tablesOf }));
}

export function useHall(eventId: string) {
  return useQuery(orpc.tables.hall.queryOptions({ input: { eventId } }));
}

/** A family and the table it goes to, or null to take it off its table. */
export type Move = { id: string; label: string | null };

export type HallChange = {
  hall?: Hall;
  moves?: Move[];
  /** What happened, in words, for the line beside Undo. */
  said: string;
  /** Changes in a row with the same tag undo as one, such as pressing "more seats" five times. */
  tag?: string;
};

type Step = { hall: Hall; seats: Move[]; said: string; tag?: string };
type Job = { hall: Hall } | { moves: Move[] };

const MAX_STEPS = 50;

/**
 * Every change to the hall goes through here. It shows at once, can be undone, and is sent in order, one request at a
 * time, so quick presses never overtake each other. When the server refuses, the page goes back to what it has.
 */
export function useHallChanges(eventId: string) {
  const queryClient = useQueryClient();
  const save = useMutation(orpc.tables.save.mutationOptions());
  const seat = useMutation(orpc.tables.seat.mutationOptions());
  const [steps, setSteps] = useState<Step[]>([]);
  const jobs = useRef<Job[]>([]);
  const sending = useRef(false);
  const hallKey = orpc.tables.hall.queryKey({ input: { eventId } });
  const partiesKey = orpc.parties.list.queryKey({ input: { eventId } });

  async function send() {
    if (sending.current) return;
    sending.current = true;
    try {
      for (let job = jobs.current.shift(); job; job = jobs.current.shift()) {
        if ("hall" in job) {
          await save.mutateAsync({ eventId, ...job.hall });
          continue;
        }
        const byLabel = new Map<string | null, string[]>();
        for (const { id, label } of job.moves) byLabel.set(label, [...(byLabel.get(label) ?? []), id]);
        await Promise.all([...byLabel].map(([label, partyIds]) => seat.mutateAsync({ eventId, partyIds, label })));
      }
    } catch (error) {
      jobs.current = [];
      setSteps([]);
      toast.error("Couldn't save the hall", { description: error instanceof Error ? error.message : undefined });
    } finally {
      sending.current = false;
      void queryClient.invalidateQueries({ queryKey: hallKey });
      void queryClient.invalidateQueries({ queryKey: partiesKey });
    }
  }

  /** Shows the change and queues it. Returns the hall and the seats as they were. */
  async function show(hall: Hall | undefined, moves: Move[]) {
    // A read still on its way would put the old hall back.
    await Promise.all([queryClient.cancelQueries({ queryKey: hallKey }), queryClient.cancelQueries({ queryKey: partiesKey })]);
    const before = queryClient.getQueryData<Hall>(hallKey)!;
    const parties = queryClient.getQueryData<PartyView[]>(partiesKey) ?? [];

    // The server does the same with the guests of a renamed or removed table.
    const labels = new Map<string, string | null>();
    if (hall) {
      const after = new Map(hall.tables.map((table) => [table.id, table.label]));
      for (const table of before.tables) if (after.get(table.id) !== table.label) labels.set(labelKey(table.label), after.get(table.id) ?? null);
    }
    const moved = new Map(moves.map((move) => [move.id, move.label]));
    const seats: Move[] = [];
    const next = parties.map((party) => {
      const key = party.seatLabel === null ? null : labelKey(party.seatLabel);
      const label = moved.has(party.id) ? moved.get(party.id)! : key !== null && labels.has(key) ? labels.get(key)! : party.seatLabel;
      if (label === party.seatLabel) return party;
      seats.push({ id: party.id, label: party.seatLabel });
      return { ...party, seatLabel: label };
    });

    if (hall) {
      queryClient.setQueryData(hallKey, hall);
      const last = jobs.current.at(-1);
      if (last && "hall" in last) last.hall = hall;
      else jobs.current.push({ hall });
    }
    if (seats.length > 0) queryClient.setQueryData(partiesKey, next);
    if (moves.length > 0) jobs.current.push({ moves });
    void send();
    return { hall: before, seats };
  }

  async function change({ hall, moves = [], said, tag }: HallChange) {
    const before = await show(hall, moves);
    setSteps((all) => {
      const last = all.at(-1);
      if (tag && last?.tag === tag) return [...all.slice(0, -1), { ...last, said }];
      return [...all, { ...before, said, tag }].slice(-MAX_STEPS);
    });
  }

  async function undo() {
    const step = steps.at(-1);
    if (!step) return;
    setSteps(steps.slice(0, -1));
    await show(step.hall, step.seats);
  }

  return { change, undo, said: steps.at(-1)?.said ?? null };
}
