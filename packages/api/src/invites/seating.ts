import { z } from "zod";

import type { Party } from "./party";

/** Pure seating rules, so the browser can preview auto-seating with the same answers the server gives. */

export const MAX_TABLES = 60;
export const MIN_TABLE_SEATS = 1;
export const MAX_TABLE_SEATS = 50;
/** A table the plan finds from guests alone is never smaller than this. */
export const DEFAULT_TABLE_SEATS = 10;
export const TABLE_LABEL_MAX = 60;
export const TABLE_SHAPES = ["round", "square", "long"] as const;

export const tableSchema = z.object({
  /** Stable for the life of the table, so a rename keeps the guests on it. */
  id: z.string().min(1).max(120),
  label: z.string().trim().min(1).max(TABLE_LABEL_MAX),
  seats: z.number().int().min(MIN_TABLE_SEATS).max(MAX_TABLE_SEATS),
  shape: z.enum(TABLE_SHAPES),
  /** A long table that runs from the stage back instead of along it. */
  turned: z.boolean().optional(),
  /** Where it stands, in steps of the hall's grid. New tables and older plans have none; `placeHall` finds them a spot. */
  floor: z.string().min(1).max(60).optional(),
  x: z.number().int().min(0).max(59).optional(),
  y: z.number().int().min(0).max(59).optional(),
});
export type Table = z.infer<typeof tableSchema>;

/** Labels match the way the arrangements group them: case and spacing don't count. */
export const labelKey = (label: string) => label.trim().toLowerCase().replace(/\s+/g, " ");

/** A guest who sits at a table takes this many seats: those coming, or those who may. */
export function seatsTaken(party: Pick<Party, "rsvp" | "confirmedSeats" | "seats">): number {
  return party.rsvp === "yes" ? party.confirmedSeats : party.seats;
}

/**
 * The plan the host sees: the saved tables, then a round table for each seat label a guest already has that no
 * saved table answers to. Those get stable ids from their label, so they can be saved like any other table.
 */
export function planTables(saved: readonly Table[], guests: readonly Pick<Party, "seatLabel" | "seats">[]): Table[] {
  const known = new Set(saved.map((table) => labelKey(table.label)));
  const loose = new Map<string, { label: string; seats: number }>();
  for (const guest of guests) {
    if (guest.seatLabel === null) continue;
    const key = labelKey(guest.seatLabel);
    if (known.has(key)) continue;
    const found = loose.get(key) ?? { label: guest.seatLabel.trim(), seats: 0 };
    found.seats += guest.seats;
    loose.set(key, found);
  }
  const extra = [...loose].map(([key, { label, seats }]) => ({
    id: `label:${key}`,
    label,
    seats: Math.min(MAX_TABLE_SEATS, Math.max(DEFAULT_TABLE_SEATS, seats)),
    shape: "round" as const,
  }));
  return [...saved, ...extra];
}

/** Why a table list can't be saved, or null when it can. Labels must be unique whatever their case. */
export function tablesProblem(tables: readonly Table[]): string | null {
  if (tables.length > MAX_TABLES) return `At most ${MAX_TABLES} tables.`;
  const ids = new Set(tables.map((table) => table.id));
  if (ids.size !== tables.length) return "Each table needs its own id.";
  const keys = new Set(tables.map((table) => labelKey(table.label)));
  if (keys.size !== tables.length) return "Two tables have the same name.";
  return null;
}

export type Seating = { placed: { partyId: string; label: string }[]; leftOut: string[] };

export type Seatable = Pick<Party, "id" | "seats" | "confirmedSeats" | "rsvp" | "revoked" | "side" | "seatLabel">;

/**
 * Seats the guests nobody has placed yet. Those already at a table stay put and count against its seats. Larger
 * parties go first, each to the table it fills most tightly, and a table that already has their side is preferred.
 * Anyone who can't fit, or who isn't coming, is left for the host to decide.
 */
export function autoSeat(tables: readonly Table[], parties: readonly Seatable[]): Seating {
  const free = freeSeats(tables, parties);
  const sides = new Map(tables.map((table) => [labelKey(table.label), new Set<number>()]));
  const unseated: Seatable[] = [];

  for (const party of parties) {
    if (party.revoked || party.rsvp === "no") continue;
    const key = party.seatLabel === null ? null : labelKey(party.seatLabel);
    if (key !== null && free.has(key)) {
      if (party.side !== null) sides.get(key)!.add(party.side);
    } else if (seatsTaken(party) > 0) {
      unseated.push(party);
    }
  }

  unseated.sort((a, b) => seatsTaken(b) - seatsTaken(a));
  const placed: Seating["placed"] = [];
  const leftOut: string[] = [];

  for (const party of unseated) {
    const size = seatsTaken(party);
    let best: { table: Table; sideMatch: boolean; spare: number } | null = null;
    for (const table of tables) {
      const key = labelKey(table.label);
      const spare = free.get(key)! - size;
      if (spare < 0) continue;
      const sideMatch = party.side !== null && sides.get(key)!.has(party.side);
      const better = !best || (sideMatch && !best.sideMatch) || (sideMatch === best.sideMatch && spare < best.spare);
      if (better) best = { table, sideMatch, spare };
    }
    if (!best) {
      leftOut.push(party.id);
      continue;
    }
    const key = labelKey(best.table.label);
    free.set(key, best.spare);
    if (party.side !== null) sides.get(key)!.add(party.side);
    placed.push({ partyId: party.id, label: best.table.label });
  }

  return { placed, leftOut };
}

/** Seats each table still has once every family already at it is counted. Keyed by `labelKey`. */
export function freeSeats(tables: readonly Table[], parties: readonly Seatable[]): Map<string, number> {
  const free = new Map(tables.map((table) => [labelKey(table.label), table.seats]));
  for (const party of parties) {
    if (party.revoked || party.rsvp === "no" || party.seatLabel === null) continue;
    const key = labelKey(party.seatLabel);
    if (free.has(key)) free.set(key, free.get(key)! - seatsTaken(party));
  }
  return free;
}

/**
 * Takes the first table, in the plan's order, with room for `size` and marks those seats used in `free`. Lines
 * claimed earlier in the same batch are counted because they already reduced `free`. Null when nothing has room.
 */
export function claimFirstTable(tables: readonly Table[], free: Map<string, number>, size: number): Table | null {
  const table = tables.find((t) => free.get(labelKey(t.label))! >= size) ?? null;
  if (table) free.set(labelKey(table.label), free.get(labelKey(table.label))! - size);
  return table;
}
