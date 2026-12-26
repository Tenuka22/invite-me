import type { PlacedTable } from "@invite-me/api/invites/hall";
import { DEFAULT_TABLE_SEATS, type Table, labelKey, seatsTaken } from "@invite-me/api/invites/seating";
import type { PartyView } from "@invite-me/api/invites/store";

export type Seated = { table: PlacedTable; guests: PartyView[]; taken: number; free: number };
export type Fill = "empty" | "room" | "full" | "over";

/** Everyone who needs a seat, by table and still waiting. Guests who can't come and links switched off are left out. */
export function seatingOf(tables: readonly PlacedTable[], parties: readonly PartyView[]) {
  const seated: Seated[] = tables.map((table) => ({ table, guests: [], taken: 0, free: table.seats }));
  const at = new Map(seated.map((s) => [labelKey(s.table.label), s]));
  const guests = parties.filter((p) => !p.revoked && p.rsvp !== "no");
  const waiting: PartyView[] = [];
  for (const party of guests) {
    const spot = party.seatLabel === null ? undefined : at.get(labelKey(party.seatLabel));
    if (!spot) {
      waiting.push(party);
      continue;
    }
    spot.guests.push(party);
    spot.taken += seatsTaken(party);
    spot.free -= seatsTaken(party);
  }
  return { seated, guests, waiting, people: guests.reduce((sum, p) => sum + seatsTaken(p), 0), sitting: seated.reduce((sum, s) => sum + s.taken, 0) };
}

export const fillOf = ({ taken, free }: Pick<Seated, "taken" | "free">): Fill => (free < 0 ? "over" : free === 0 ? "full" : taken === 0 ? "empty" : "room");
export const freeWords = (free: number) => (free < 0 ? `${-free} too many` : free === 0 ? "Full" : `${free} free`);

/** What the next table is like: as most tables already out are. */
export function usualTable(tables: readonly Table[]): Pick<Table, "seats" | "shape"> {
  const count = new Map<string, number>();
  let most: Pick<Table, "seats" | "shape"> = { seats: DEFAULT_TABLE_SEATS, shape: "round" };
  let best = 0;
  for (const { seats, shape } of tables) {
    const n = (count.get(`${shape}${seats}`) ?? 0) + 1;
    count.set(`${shape}${seats}`, n);
    if (n > best) [most, best] = [{ seats, shape }, n];
  }
  return most;
}
