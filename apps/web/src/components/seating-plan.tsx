import { type Hall, type PlacedTable, floorTitle, nextLabel, placeHall, tablesFor } from "@invite-me/api/invites/hall";
import { MAX_TABLES, MAX_TABLE_SEATS, MIN_TABLE_SEATS, TABLE_SHAPES, type Table as HallTable, autoSeat, labelKey, seatsTaken } from "@invite-me/api/invites/seating";
import type { PartyView } from "@invite-me/api/invites/store";
import { Button, Dialog, DialogClose, DialogContent, EmptyState, FilterChips, NumberField, SearchField, SegmentedControl, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type TableSort, buttonStyles } from "@invite-me/ui/components";
import { WIDE, useMediaQuery } from "@invite-me/ui/lib/hooks/use-media-query";
import { cn } from "@invite-me/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, Plus, Trash2, Undo2 } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from "react";

import { TablePicture } from "@/components/hall-drawing";
import { HallView } from "@/components/hall-view";
import { TableName } from "@/components/table-name";
import { type Couple, peopleCount, seatCount, useCouple, whoseGuest } from "@/lib/guest-labels";
import { type Fill, type Seated, fillOf, freeWords, seatingOf, usualTable } from "@/lib/hall-seats";
import type { Move, useHallChanges } from "@/lib/use-tables";

const families = (n: number) => (n === 1 ? "1 family" : `${n} families`);
const matches = (text: string, needle: string) => text.toLowerCase().includes(needle);

/** "4 people, Binuri's guest, no reply yet" */
function about(party: PartyView, couple: Couple | null) {
  const answer = party.rsvp === "yes" ? "coming" : party.rsvp === "maybe" ? "maybe" : "no reply yet";
  return [peopleCount(seatsTaken(party)), whoseGuest(party.side, couple), answer].filter(Boolean).join(", ");
}

/** The seating in the order it is made: the hall, the tables in it and how many sit at each, then a table for every guest. */
export function SeatingPlan({ eventId, hall, parties, changes: { change, undo, said }, view, onView }: { eventId: string; hall: Hall; parties: PartyView[]; changes: ReturnType<typeof useHallChanges>; view: "guests" | "tables" | "map"; onView: (view: "guests" | "tables" | "map") => void }) {
  const couple = useCouple(eventId);
  const [query, setQuery] = useState("");
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [tableId, setTableId] = useState<string | null>(null);
  // The line with Undo leaves by itself, so it doesn't lie over the list.
  const [stale, setStale] = useState<string | null>(said);
  useEffect(() => {
    const timer = setTimeout(() => setStale(said), UNDO_MS);
    return () => clearTimeout(timer);
  }, [said]);

  const placed = useMemo(() => placeHall(hall), [hall]);
  const { tables } = placed;
  const { seated, guests, waiting, people, sitting } = useMemo(() => seatingOf(tables, parties), [tables, parties]);
  const plan = useMemo(() => autoSeat(tables, parties), [tables, parties]);
  const like = useMemo(() => usualTable(tables), [tables]);
  const missing = useMemo(() => (tables.length > 0 && plan.leftOut.length > 0 ? tablesFor(tables, parties, like).slice(tables.length) : []), [tables, parties, plan, like]);

  if (view === "guests" && guests.length === 0) {
    return (
      <Sheet>
        <EmptyState
          title="Nobody to seat yet"
          description="Add your guests first. They wait here until you give them a table."
          action={
            <Link to="/invitations/$id/guests" params={{ id: eventId }} className={buttonStyles({ variant: "primary" })}>
              Add guests
            </Link>
          }
        />
      </Sheet>
    );
  }

  /** Tables found only from guests' labels are written down with the first move, or an emptied one would vanish. */
  const written = hall.tables.every((t) => t.floor !== undefined);
  const move = (moves: Move[], words: string) => void change({ hall: written ? undefined : placed, moves, said: words });
  /** `last` is the table that was touched. When it grew into another, it is the one that steps aside. */
  const setTables = (next: HallTable[], words: string, { tag, last }: { tag?: string; last?: string } = {}) => void change({ hall: placeHall({ ...placed, tables: next }, last), said: words, tag });
  const seat = (party: PartyView, table: PlacedTable) => move([{ id: party.id, label: table.label }], `${party.displayName} at ${table.label}.`);
  const leave = (party: PartyView) => move([{ id: party.id, label: null }], `${party.displayName} has no table now.`);
  const newTable = (seats = like.seats) => ({ id: crypto.randomUUID(), label: nextLabel(tables), seats, shape: like.shape });
  const addTable = () => {
    const table = newTable();
    setTables([...tables, table], `Added ${table.label}.`);
  };
  /** A family too big for the usual table gets one its own size. */
  const seatAtNew = (party: PartyView) => {
    const table = newTable(Math.max(like.seats, seatsTaken(party)));
    void change({ hall: placeHall({ ...placed, tables: [...tables, table] }), moves: [{ id: party.id, label: table.label }], said: `${party.displayName} at ${table.label}, a new table.` });
  };

  if (view === "guests" && tables.length === 0) {
    return (
      <Sheet>
        <EmptyState title="Make your tables first" description={`You have ${peopleCount(people)} to seat.`} action={<Button onClick={() => onView("tables")}>Make tables</Button>} />
      </Sheet>
    );
  }
  const chairs = tables.reduce((sum, t) => sum + t.seats, 0);
  const used = seated.filter((s) => s.taken > 0).length;
  const [title, line] =
    view === "map"
      ? ["Your hall", "Set the room, the stage and the doors. You can change them at any time."]
      : view === "tables"
        ? tables.length === 0
          ? ["How many tables?", people > 0 ? `You have ${peopleCount(people)} to seat.` : "You can add more later."]
          : [`${tables.length === 1 ? "1 table" : `${tables.length} tables`}, ${seatCount(chairs)}`, people > 0 ? `You have ${peopleCount(people)} to seat.` : "Choose how many sit at each."]
        : waiting.length === 0
          ? ["Everyone has a table", `${peopleCount(people)} at ${used === 1 ? "1 table" : `${used} tables`}`]
          : [`${families(waiting.length)} to seat`, `${sitting} of ${peopleCount(people)} seated`];

  const needle = query.trim().toLowerCase();
  const family = guests.find((p) => p.id === familyId) ?? null;
  const open = seated.find((s) => s.table.id === tableId) ?? null;

  const waitingShown = waiting.filter((p) => matches(p.displayName, needle));
  // In the order of the tables, so families who sit together are listed together.
  const seatedShown = seated.flatMap((spot) => spot.guests.filter((p) => matches(p.displayName, needle)).map((party) => ({ party, spot })));
  const searched = seated.filter((s) => needle === "" || matches(s.table.label, needle) || s.guests.some((p) => matches(p.displayName, needle)));

  return (
    <Sheet>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="mr-auto">
            <h2 className="font-ceremony text-heading leading-tight">{title}</h2>
            <p className="text-text-muted">{line}</p>
          </div>
          {view === "map" || tables.length === 0 || guests.length < SEARCH_FROM ? null : (
            <SearchField
              className="w-full md:w-72"
              hideLabel
              label={view === "tables" ? "Find a guest or table" : "Find a guest"}
              placeholder={view === "tables" ? "Find a guest or table" : "Find a guest"}
              value={query}
              onValueChange={setQuery}
              count={needle ? (view === "tables" ? searched.length : waitingShown.length + seatedShown.length) : undefined}
              countText={(n) => `${n} found`}
            />
          )}
          {view !== "map" && (missing.length > 0 || (view === "guests" && plan.placed.length > 0)) ? (
            <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:flex-1">
              {missing.length > 0 ? (
                <Button variant={view === "tables" || plan.placed.length > 0 ? "secondary" : "primary"} onClick={() => setTables([...tables, ...missing], `Added ${missing.length === 1 ? "1 table" : `${missing.length} tables`}.`)}>
                  Add {missing.length} more {missing.length === 1 ? "table" : "tables"}
                </Button>
              ) : null}
              {view === "guests" && plan.placed.length > 0 ? (
                <Button onClick={() => move(plan.placed.map(({ partyId, label }) => ({ id: partyId, label })), `Seated ${families(plan.placed.length)}.`)}>Seat everyone for me</Button>
              ) : null}
            </div>
          ) : null}
        </div>
        {view === "guests" && waiting.length > 0 ? (
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-sunken">
            <span className="block h-full rounded-full bg-betel transition-[width] duration-(--duration-slow)" style={{ width: `${(100 * sitting) / Math.max(people, 1)}%` }} />
          </div>
        ) : null}
      </div>

      {view === "map" ? (
        <>
          <HallView eventId={eventId} hall={placed} seated={seated} onOpen={setTableId} />
          <NextStep onPress={() => onView("tables")}>Next: tables</NextStep>
        </>
      ) : view === "guests" ? (
        waitingShown.length + seatedShown.length === 0 ? (
          <p className="text-text-muted">No guest has that name.</p>
        ) : (
          <>
            {waitingShown.length > 0 ? (
              <Group title="Need a table" count={waitingShown.length}>
                {waitingShown.map((party) => (
                  <GuestRow key={party.id} party={party} couple={couple} onPress={() => setFamilyId(party.id)} />
                ))}
              </Group>
            ) : null}
            {seatedShown.length > 0 ? (
              <Group title="Seated" count={seatedShown.length}>
                {seatedShown.map(({ party, spot }) => (
                  <GuestRow key={party.id} party={party} couple={couple} spot={spot} onPress={() => setFamilyId(party.id)} />
                ))}
              </Group>
            ) : null}
          </>
        )
      ) : tables.length === 0 ? (
        <FirstTables parties={parties} onMake={(made) => setTables(made, `Made ${made.length === 1 ? "1 table" : `${made.length} tables`}.`)} />
      ) : (
        <>
          {tables.length > 1 && !needle ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-sunken px-4 py-3">
              <p className="font-semibold">Seats at every table</p>
              <NumberField label="Seats at every table" value={like.seats} onValueChange={(seats) => setTables(tables.map((t) => ({ ...t, seats })), `Every table has ${seatCount(seats)}.`, { tag: "seats:all" })} min={MIN_TABLE_SEATS} max={MAX_TABLE_SEATS} />
            </div>
          ) : null}
          <TablesList
            seated={searched}
            floors={placed.floors.length > 1 ? new Map(placed.floors.map((f) => [f.id, floorTitle(placed, f)])) : null}
            needle={needle}
            onOpen={setTableId}
            onSeats={(table, seats) => setTables(tables.map((t) => (t.id === table.id ? { ...t, seats } : t)), `${table.label} has ${seatCount(seats)}.`, { tag: `seats:${table.id}`, last: table.id })}
          />
          {needle ? null : (
            <Button variant="secondary" className="justify-self-start max-sm:w-full" disabled={tables.length >= MAX_TABLES} icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={addTable}>
              Add a table
            </Button>
          )}
          <NextStep onPress={() => onView("guests")}>Next: seat your guests</NextStep>
        </>
      )}

      {said && said !== stale && !family && !open ? (
        <div className="sticky bottom-[calc(var(--tabbar-h)+0.75rem)] z-(--z-sticky) flex items-center justify-between gap-3 justify-self-center rounded-full bg-betel py-1 pl-5 pr-1.5 text-white shadow-overlay">
          <p role="status" className="line-clamp-1 text-label font-medium">
            {said}
          </p>
          <button type="button" onClick={() => void undo()} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-label font-semibold outline-current hover:bg-white/15">
            <Undo2 className="size-4" strokeWidth={2} aria-hidden />
            Undo
          </button>
        </div>
      ) : null}

      <Dialog open={family !== null} onOpenChange={(next) => !next && setFamilyId(null)}>
        {family ? (
          <TablePicker
            party={family}
            couple={couple}
            seated={seated}
            onPick={(table) => {
              seat(family, table);
              setFamilyId(null);
            }}
            onNew={
              tables.length < MAX_TABLES
                ? () => {
                    seatAtNew(family);
                    setFamilyId(null);
                  }
                : undefined
            }
            onLeave={() => {
              leave(family);
              setFamilyId(null);
            }}
          />
        ) : null}
      </Dialog>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setTableId(null)}>
        {open ? (
          <TableSheet
            key={open.table.id}
            spot={open}
            tables={tables}
            guests={guests}
            couple={couple}
            onSeat={(party) => seat(party, open.table)}
            onLeave={leave}
            onEdit={(patch, words, tag) => setTables(tables.map((t) => (t.id === open.table.id ? { ...t, ...patch } : t)), words, { tag, last: open.table.id })}
            onRemove={() => {
              setTables(tables.filter((t) => t.id !== open.table.id), `Removed ${open.table.label}.`);
              setTableId(null);
            }}
          />
        ) : null}
      </Dialog>
    </Sheet>
  );
}

/** With fewer guests than this you can see them all, so there is nothing to search. */
const SEARCH_FROM = 8;

/** How long the line with Undo stays. */
const UNDO_MS = 8000;

const ROW = "flex min-h-18 w-full items-center gap-3 rounded-md py-3 text-left transition-colors hover:bg-sunken/60 sm:px-3";

function Sheet({ children }: { children: ReactNode }) {
  return <section aria-label="Seating" className="grid grid-cols-[minmax(0,1fr)] gap-5 rounded-xl bg-surface px-4 py-5 shadow-rest sm:p-6 print:hidden">{children}</section>;
}

/** Families at a table, told apart by colour: their chairs and the number by their name match. */
const COLOURS = [
  { fill: "var(--betel)", ink: "white" },
  { fill: "var(--turmeric)", ink: "var(--betel)" },
  { fill: "color-mix(in oklab, var(--areca) 42%, white)", ink: "var(--betel)" },
  { fill: "color-mix(in oklab, var(--leaf-fill) 85%, black)", ink: "white" },
  { fill: "var(--leaf-dry)", ink: "white" },
  { fill: "var(--leaf-edge)", ink: "var(--betel)" },
];
const colourOf = (i: number) => COLOURS[i % COLOURS.length]!;
const badge = (i: number): CSSProperties => ({ background: colourOf(i).fill, color: colourOf(i).ink });
/** Every taken chair's colour, family by family. */
const paintOf = (guests: readonly PartyView[]) => guests.flatMap((party, i) => Array.from({ length: seatsTaken(party) }, () => colourOf(i).fill));

/** The families at a table, each with the colour of its chairs. A name that was looked for is marked. */
function Families({ guests, needle = "", className }: { guests: readonly PartyView[]; needle?: string; className?: string }) {
  if (guests.length === 0) return <span className="text-label text-text-muted">Nobody yet</span>;
  return (
    <span className={cn("flex flex-wrap gap-x-4 gap-y-1", className)}>
      {guests.map((party, i) => (
        <span key={party.id} className="flex min-w-0 items-center gap-1.5 text-label">
          <span className="grid size-5 shrink-0 place-items-center rounded-full text-caption font-semibold leading-none tabular-nums" style={badge(i)}>
            {seatsTaken(party)}
          </span>
          <span className={cn("min-w-0 break-words", needle !== "" && matches(party.displayName, needle) && "font-bold underline underline-offset-2")}>{party.displayName}</span>
        </span>
      ))}
    </span>
  );
}

const PILL: Record<Fill, string> = { empty: "bg-sunken", room: "bg-young text-betel", full: "bg-betel text-white", over: "bg-danger-soft text-danger" };
const FreePill = ({ spot }: { spot: Seated }) => <span className={cn("inline-block whitespace-nowrap rounded-full px-3 py-1 text-label font-semibold", PILL[fillOf(spot)])}>{freeWords(spot.free)}</span>;

/** A table as a row to press: what it looks like, who is there and what is free. `children` go under it, outside the press. */
function TableLine({ spot, floor, needle, disabled, onPress, children }: { spot: Seated; floor?: string; needle?: string; disabled?: boolean; onPress: () => void; children?: ReactNode }) {
  const { table, guests, taken } = spot;
  return (
    <li>
      <button type="button" disabled={disabled} onClick={onPress} className={cn(ROW, "items-start disabled:pointer-events-none disabled:opacity-50")}>
        <TablePicture table={table} taken={taken} paint={paintOf(guests)} className="size-13 shrink-0" />
        <span className="grid min-w-0 flex-1 gap-1.5">
          <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="min-w-0 break-words font-semibold">
              {table.label}
              <span className="block text-label font-normal text-text-muted">
                {taken} of {table.seats} seats{floor ? `, ${floor}` : ""}
              </span>
            </span>
            <FreePill spot={spot} />
          </span>
          <Families guests={guests} needle={needle} className="flex-col" />
        </span>
      </button>
      {children}
    </li>
  );
}

const byName = new Intl.Collator("en", { numeric: true });
const SHOW: { value: Fill | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "empty", label: "Empty" },
  { value: "room", label: "Has room" },
  { value: "full", label: "Full" },
  { value: "over", label: "Too many" },
];

/** Every table, with its number of seats to change on the spot: a real table on a wide screen, rows on a phone. */
function TablesList({ seated, floors, needle, onOpen, onSeats }: { seated: Seated[]; /** Names of the floors, or null when there is only one. */ floors: ReadonlyMap<string, string> | null; needle: string; onOpen: (tableId: string) => void; onSeats: (table: PlacedTable, seats: number) => void }) {
  const seatsField = ({ table }: Seated) => <NumberField label={`Seats at ${table.label}`} value={table.seats} onValueChange={(seats) => onSeats(table, seats)} min={MIN_TABLE_SEATS} max={MAX_TABLE_SEATS} />;
  const wide = useMediaQuery(WIDE);
  const [show, setShow] = useState<Fill | "all">("all");
  const [sort, setSort] = useState<{ by: "name" | "free"; down: boolean }>({ by: "name", down: false });
  const count = (fill: Fill | "all") => (fill === "all" ? seated.length : seated.filter((s) => fillOf(s) === fill).length);
  // A choice whose last table just changed goes back to all of them.
  const chosen = count(show) > 0 ? show : "all";
  const rows = seated.filter((s) => chosen === "all" || fillOf(s) === chosen).sort((a, b) => (sort.down ? -1 : 1) * (sort.by === "free" ? a.free - b.free : 0) || (sort.by === "name" && sort.down ? -1 : 1) * byName.compare(a.table.label, b.table.label));
  const head = (by: "name" | "free") => ({
    sortable: true,
    sort: (sort.by !== by ? "none" : sort.down ? "descending" : "ascending") as TableSort,
    // The first press on "Free" brings the most room to the top.
    onSort: () => setSort(sort.by === by ? { by, down: !sort.down } : { by, down: by === "free" }),
  });
  if (seated.length === 0) return <p className="text-text-muted">No guest or table has that name.</p>;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <FilterChips aria-label="Which tables" value={chosen} onValueChange={(next) => setShow(next as Fill | "all")} options={SHOW.filter(({ value }) => count(value) > 0).map((o) => ({ ...o, count: count(o.value) }))} />
      {wide ? (
        <Table aria-label="Tables" className="min-w-0 table-fixed">
          <TableHeader>
            <TableRow className="border-t-0 hover:bg-transparent">
              <TableHead className="w-48 bg-surface" {...head("name")}>
                Table
              </TableHead>
              <TableHead className="bg-surface">Who sits there</TableHead>
              {floors ? <TableHead className="w-32 bg-surface">Floor</TableHead> : null}
              <TableHead className="w-64 bg-surface">Seats</TableHead>
              <TableHead className="w-32 bg-surface" {...head("free")}>
                Free
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((spot) => (
              <TableRow key={spot.table.id} className="relative cursor-pointer" onClick={() => onOpen(spot.table.id)}>
                <TableCell>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(spot.table.id);
                    }}
                    className="flex min-h-11 w-full items-center gap-3 text-left font-semibold"
                  >
                    <TablePicture table={spot.table} taken={spot.taken} paint={paintOf(spot.guests)} className="size-12 shrink-0" />
                    <span className="min-w-0 break-words">{spot.table.label}</span>
                  </button>
                </TableCell>
                <TableCell>
                  <Families guests={spot.guests} needle={needle} />
                </TableCell>
                {floors ? <TableCell className="break-words text-label">{floors.get(spot.table.floor)}</TableCell> : null}
                <TableCell onClick={(event) => event.stopPropagation()}>{seatsField(spot)}</TableCell>
                <TableCell>
                  <FreePill spot={spot} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <ul aria-label="Tables" className="grid grid-cols-[minmax(0,1fr)] [&>li]:border-b [&>li]:border-border">
          {rows.map((spot) => (
            <TableLine key={spot.table.id} spot={spot} floor={floors?.get(spot.table.floor)} needle={needle} onPress={() => onOpen(spot.table.id)}>
              <div className="pb-4 pl-16">{seatsField(spot)}</div>
            </TableLine>
          ))}
        </ul>
      )}
    </div>
  );
}

function Group({ title, count, children }: { title: string; count: number; children: ReactNode[] }) {
  return (
    <section aria-label={title}>
      <h3 className="flex items-baseline justify-between gap-3 border-b border-border-strong pb-2 font-ceremony text-title">
        {title}
        <span className="text-label font-semibold tabular-nums text-text-muted">{families(count)}</span>
      </h3>
      <Rows label={title} empty="">
        {children}
      </Rows>
    </section>
  );
}

/** The chairs of one family at a table; the others there are only pencilled in. */
const seatsOf = (party: PartyView, { guests }: Seated) => guests.flatMap((p) => Array.from({ length: seatsTaken(p) }, () => (p === party ? "var(--betel)" : "color-mix(in oklab, var(--betel) 24%, white)")));

/** A family and where it sits: its own chairs dark on a drawing of the table. Pressing it chooses a table, or another one. */
function GuestRow({ party, couple, spot, onPress }: { party: PartyView; couple: Couple | null; spot?: Seated; onPress: () => void }) {
  return (
    <li>
      <button type="button" onClick={onPress} className={cn(ROW, "group/row gap-4")}>
        {spot ? <TablePicture table={spot.table} taken={spot.taken} paint={seatsOf(party, spot)} className="size-16 shrink-0" /> : <span aria-hidden className="m-1 grid size-14 shrink-0 place-items-center rounded-full border-2 border-dashed border-border-strong font-ceremony text-title">{seatsTaken(party)}</span>}
        <span className="min-w-0 flex-1">
          <span className="block break-words font-semibold leading-snug">{party.displayName}</span>
          <span className="block text-label text-text-muted">{about(party, couple)}</span>
        </span>
        {spot ? (
          <span className="inline-flex max-w-[40%] shrink-0 items-center gap-1 rounded-full bg-sunken py-2 pl-4 pr-2.5 text-label font-semibold transition-colors group-hover/row:bg-young group-hover/row:text-betel">
            <span className="truncate">{spot.table.label}</span>
            <ChevronRight className="size-4 shrink-0" strokeWidth={2} aria-hidden />
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-young px-4 py-2 text-label font-semibold text-betel">Choose table</span>
        )}
      </button>
    </li>
  );
}

function Rows({ label, empty, children }: { label: string; empty: string; children: ReactNode[] }) {
  return children.length === 0 ? (
    <p className="text-text-muted">{empty}</p>
  ) : (
    <ul aria-label={label} className={cn("grid grid-cols-[minmax(0,1fr)] gap-x-8 [&>li]:border-b [&>li]:border-border", children.length > 6 ? "xl:grid-cols-2" : "[&>li:last-child]:border-b-0")}>
      {children}
    </ul>
  );
}

/** On to the next step, at the end of the one before. */
function NextStep({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <div className="flex justify-end border-t border-border pt-5">
      <Button size="lg" className="max-sm:w-full" onClick={onPress}>
        {children}
      </Button>
    </div>
  );
}

/** Before there are tables: only how many. It starts at as many as the guests need; the seats at each are set once they are there. */
function FirstTables({ parties, onMake }: { parties: PartyView[]; onMake: (tables: HallTable[]) => void }) {
  const needed = useMemo(() => tablesFor([], parties, usualTable([])), [parties]);
  const [chosen, setChosen] = useState<number | null>(null);
  const count = chosen ?? Math.max(1, needed.length);
  const make = () => {
    const made = needed.slice(0, count);
    while (made.length < count) made.push({ id: crypto.randomUUID(), label: nextLabel(made), ...usualTable([]) });
    onMake(made);
  };
  return (
    <div className="grid justify-items-start gap-5">
      <NumberField label="Tables" value={count} onValueChange={setChosen} min={1} max={MAX_TABLES} />
      <Button size="lg" className="max-sm:w-full" onClick={make}>
        Make {count === 1 ? "1 table" : `${count} tables`}
      </Button>
      <p className="text-label text-text-muted">Next you choose how many sit at each one.</p>
    </div>
  );
}

/** Which table a family goes to. Tables with room come first; the others say why they can't be picked. */
function TablePicker({ party, couple, seated, onPick, onNew, onLeave }: { party: PartyView; couple: Couple | null; seated: Seated[]; onPick: (table: PlacedTable) => void; /** Left out when the hall has all the tables it can. */ onNew?: () => void; onLeave: () => void }) {
  const size = seatsTaken(party);
  const now = seated.find((s) => s.guests.includes(party));
  const others = seated.filter((s) => s !== now);
  const fits = others.filter((s) => s.free >= size);
  const full = others.filter((s) => s.free < size);
  return (
    <DialogContent title={now ? party.displayName : `Seat ${party.displayName}`} description={about(party, couple)}>
      {now ? (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-md bg-young py-2 pl-4 pr-2">
          <p className="min-w-0 break-words font-semibold">At {now.table.label}</p>
          <Button variant="secondary" onClick={onLeave}>
            Take off
          </Button>
        </div>
      ) : null}
      {now ? <h3 className="font-semibold">{others.length > 0 ? "Move to another table" : "There are no other tables."}</h3> : null}
      {onNew ? (
        <div className="mb-4 grid gap-2">
          {fits.length === 0 ? <p className="text-text-muted">No {now ? "other " : ""}table has {size} free.</p> : null}
          <Button variant={fits.length === 0 ? "primary" : "secondary"} icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onNew}>
            Put them at a new table
          </Button>
        </div>
      ) : null}
      <ul aria-label="Tables" className="grid grid-cols-[minmax(0,1fr)] pb-4 [&>li]:border-b [&>li]:border-border">
        {[...fits, ...full].map((spot) => (
          <TableLine key={spot.table.id} spot={spot} disabled={spot.free < size} onPress={() => onPick(spot.table)} />
        ))}
      </ul>
    </DialogContent>
  );
}

/** One table: who sits at it. A press ticks a family on or off, and the count follows. */
function TableSheet({ spot: { table, guests: there, taken, free }, tables, guests, couple, onSeat, onLeave, onEdit, onRemove }: { spot: Seated; tables: PlacedTable[]; guests: PartyView[]; couple: Couple | null; onSeat: (party: PartyView) => void; onLeave: (party: PartyView) => void; onEdit: (patch: Partial<HallTable>, words: string, tag?: string) => void; onRemove: () => void }) {
  const [query, setQuery] = useState("");
  // Those here when it opened stay on top, so a row never jumps away from the finger.
  const [first] = useState(() => new Set(there.map((p) => p.id)));
  const known = useMemo(() => new Set(tables.map((t) => labelKey(t.label))), [tables]);
  const here = new Set(there.map((p) => p.id));
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const needle = query.trim().toLowerCase();
  const elsewhere = (p: PartyView) => !here.has(p.id) && p.seatLabel !== null && known.has(labelKey(p.seatLabel));
  // Guests of other tables only come up when they are looked for by name.
  const shown = guests.filter((p) => (needle ? matches(p.displayName, needle) : first.has(p.id) || here.has(p.id) || touched.has(p.id) || !elsewhere(p))).sort((a, b) => Number(first.has(b.id)) - Number(first.has(a.id)));
  return (
    <DialogContent
      title={table.label}
      footer={
        <>
          <p role="status" className={cn("mr-auto font-semibold tabular-nums", free < 0 && "text-danger")}>
            {taken} of {table.seats}, {free < 0 ? `${-free} too many` : free === 0 ? "full" : `${free} free`}
          </p>
          <DialogClose render={<Button />}>Done</DialogClose>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 pb-4">
        <TablePicture table={table} taken={taken} paint={paintOf(there)} count className="mx-auto h-40 max-w-full" />
        <SearchField hideLabel label="Find a guest" placeholder="Find any guest" value={query} onValueChange={setQuery} count={needle ? shown.length : undefined} countText={(n) => `${n} found`} />
        {shown.length > 0 ? (
          <ul aria-label={`Guests for ${table.label}`} className="grid grid-cols-[minmax(0,1fr)] [&>li]:border-b [&>li]:border-border">
            {shown.map((party) => {
              const on = here.has(party.id);
              return (
                <li key={party.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    className={ROW}
                    onClick={() => {
                      setTouched(new Set([...touched, party.id]));
                      if (on) onLeave(party);
                      else onSeat(party);
                    }}
                  >
                    <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-sm border-2 transition-colors", on ? "border-transparent" : "border-border-strong")} style={on ? badge(there.indexOf(party)) : undefined}>
                      {on ? <Check className="size-5" strokeWidth={2.5} /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-semibold">{party.displayName}</span>
                      <span className="block text-label text-text-muted">{elsewhere(party) ? `At ${party.seatLabel} now. Press to move here.` : about(party, couple)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-text-muted">{needle ? "No guest has that name." : "Everyone already has a table. Search a name to move someone here."}</p>
        )}
        <div className="grid gap-3 pt-2">
          <h3 className="font-semibold">Change this table</h3>
          <TableName key={table.label} table={table} tables={tables} onRename={(label) => onEdit({ label }, `${table.label} is now ${label}.`)} />
          <SegmentedControl aria-label="Shape" value={table.shape} onValueChange={(shape) => onEdit({ shape: shape as HallTable["shape"] }, `${table.label} is ${shape} now.`)} options={TABLE_SHAPES.map((shape) => ({ value: shape, label: shape[0]!.toUpperCase() + shape.slice(1) }))} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <NumberField label={`Seats at ${table.label}`} value={table.seats} onValueChange={(seats) => onEdit({ seats }, `${table.label} has ${seatCount(seats)}.`, `seats:${table.id}`)} min={MIN_TABLE_SEATS} max={MAX_TABLE_SEATS} />
            <Button variant="secondary" icon={<Trash2 className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onRemove}>
              Remove table
            </Button>
          </div>
        </div>
      </div>
    </DialogContent>
  );
}
