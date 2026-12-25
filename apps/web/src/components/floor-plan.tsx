import { type Table, MAX_TABLE_SEATS, MAX_TABLES, MIN_TABLE_SEATS, DEFAULT_TABLE_SEATS, autoSeat, labelKey, seatsTaken, tablesProblem } from "@invite-me/api/invites/seating";
import type { PartyView } from "@invite-me/api/invites/store";
import { Button, Dialog, DialogContent, EmptyState, Field, Input, NumberField, SegmentedControl, Skeleton } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { Plus } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, useMemo, useRef, useState } from "react";

import { useParties } from "@/lib/use-parties";
import { useMoveGuests, useSaveTables, useTables } from "@/lib/use-tables";

type Spot = { x: number; y: number };

/** Chair positions in percent of the table's box. Round tables ring their chairs; long ones take a row each side. */
function chairSpots({ shape, seats }: Table): Spot[] {
  if (shape === "round") {
    return Array.from({ length: seats }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / seats;
      return { x: 50 + 41 * Math.cos(angle), y: 50 + 41 * Math.sin(angle) };
    });
  }
  const top = Math.ceil(seats / 2);
  const row = (count: number, y: number) => Array.from({ length: count }, (_, i) => ({ x: count === 1 ? 50 : 14 + (72 * i) / (count - 1), y }));
  return [...row(top, 13), ...row(seats - top, 87)];
}

/** Coming people fill chairs first; maybes and those who haven't answered hold the next ones. "No" is not seated. */
function tally(seated: PartyView[]) {
  let coming = 0;
  let maybe = 0;
  for (const p of seated) {
    if (p.rsvp === "yes") coming += p.confirmedSeats;
    else if (p.rsvp !== "no") maybe += p.seats;
  }
  return { coming, maybe };
}

function nextName(tables: Table[]) {
  for (let n = 1; ; n++) {
    const key = labelKey(`Table ${n}`);
    if (!tables.some((t) => labelKey(t.label) === key)) return `Table ${n}`;
  }
}

/** Drop targets carry these values in `data-drop`: the tray, and each table card. */
const TRAY = "tray";
const tableTarget = (id: string) => `table:${id}`;
/** Pointer movement shorter than this is a tap, not a drag. */
const DRAG_SLOP = 6;

type Drag = { partyId: string; from: "tray" | "table"; x: number; y: number; over: string | null };

function dropAt(x: number, y: number): string | null {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop]")?.dataset.drop ?? null;
}

/** A family as a chip. Pressing and moving drags it; a tap goes to `onClick`. */
function FamilyChip({ party, picked, onPointerDown, onClick }: { party: PartyView; picked?: boolean; onPointerDown?: (e: ReactPointerEvent<HTMLButtonElement>) => void; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onPointerDown={onPointerDown}
      onClick={onClick}
      className={cn(
        "flex min-h-11 touch-none select-none items-center gap-2 rounded-full border border-border bg-surface px-4 transition-colors hover:border-text-muted",
        picked && "border-text bg-sunken",
      )}
    >
      <span className="max-w-48 truncate">{party.displayName}</span>
      <span className="text-label text-text-muted">{seatsTaken(party)}</span>
    </button>
  );
}

type Incoming = { size: number; over: boolean };

/** A table as a card. While a family is dragged, the card says how many seats would be left and lights up under the pointer. */
function TableCard({ table, seated, picking, selected, incoming, onPress }: { table: Table; seated: PartyView[]; picking: boolean; selected: boolean; incoming: Incoming | null; onPress: () => void }) {
  const { coming, maybe } = tally(seated);
  const spots = chairSpots(table);
  const held = coming + maybe;
  const left = table.seats - held - (incoming?.size ?? 0);
  // While a family is being carried, only the table under it can be too small for them.
  const danger = left < 0 && (incoming ? incoming.over : true);
  const caption = danger ? `${-left} too many` : incoming ? (left < 0 ? "No room" : `${left} left`) : held === 0 ? "Empty" : left === 0 ? "Full" : `${left} free`;
  return (
    <button
      type="button"
      data-drop={tableTarget(table.id)}
      onClick={onPress}
      aria-pressed={selected}
      aria-label={`${table.label}, ${held} of ${table.seats} seats taken, ${coming} coming`}
      className={cn(
        "group grid content-center justify-items-center rounded-xl p-2 transition-[background-color,scale] duration-(--duration-base) hover:bg-sunken",
        selected && "bg-sunken",
        picking && "bg-young/50",
        incoming?.over && "scale-105 bg-young",
      )}
    >
      <span className={cn("relative block w-full", table.shape === "round" ? "aspect-square max-w-48" : "aspect-[9/6]")}>
        {/* The chairs, seen from above, with the tabletop laid over their inner edge. */}
        {spots.map((spot, i) => (
          <span
            key={i}
            aria-hidden
            className={cn(
              "absolute size-[13%] min-w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-(--duration-slow)",
              table.shape === "long" && "size-auto h-[17%] w-[7%]",
              i < coming ? "bg-[#23743f]" : i < held ? "bg-[#a9c98a]" : "border-[1.5px] border-border-strong/50",
            )}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
          />
        ))}
        <span className={cn("absolute grid place-content-center justify-items-center bg-[#fdf9ee] px-2 text-center text-[#12392a] shadow-rest ring-1 ring-black/8 transition-transform duration-(--duration-base) group-hover:scale-[1.03]", table.shape === "round" ? "inset-[15%] rounded-full" : "inset-x-[6%] inset-y-[20%] rounded-lg", danger && "bg-danger text-white")}>
          <span className="max-w-full truncate font-ceremony text-body leading-tight">{table.label}</span>
          <span className="font-ceremony text-heading leading-none tabular-nums">
            {held}
            <span className="text-label font-normal opacity-70"> of {table.seats}</span>
          </span>
          <span className="mt-0.5 text-caption font-semibold">{caption}</span>
        </span>
      </span>
    </button>
  );
}

/** The table you tapped: its seats left, the families at it (each can be dragged off or taken off by tap), and the edit form. */
function SeatedPanel({
  table,
  seated,
  onDragStart,
  onTakeOff,
  onEdit,
  onClose,
}: {
  table: Table;
  seated: PartyView[];
  onDragStart: (e: ReactPointerEvent<HTMLButtonElement>, party: PartyView) => void;
  onTakeOff: (party: PartyView) => void;
  onEdit: () => void;
  onClose: () => void;
}) {
  const { coming, maybe } = tally(seated);
  const free = table.seats - coming - maybe;
  return (
    <section aria-labelledby="table-panel" className="grid gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid">
          <h3 id="table-panel" className="font-ceremony text-title leading-tight">
            {table.label}
          </h3>
          <p className={cn("text-label text-text-muted", free < 0 && "text-danger")}>{free < 0 ? `Over by ${-free}` : `${free} seats left`}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="compact" onClick={onEdit}>
            Edit table
          </Button>
          <Button variant="secondary" size="compact" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
      {seated.length === 0 ? (
        <p className="text-label text-text-muted">Nobody here yet. Drag a family onto this table, or tap a family below and then the table.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {seated.map((p) => (
            <li key={p.id} className="flex items-center gap-1">
              <FamilyChip party={p} onPointerDown={(e) => onDragStart(e, p)} />
              <Button variant="secondary" size="compact" aria-label={`Take ${p.displayName} off the table`} onClick={() => onTakeOff(p)}>
                Take off
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Asked once, when there are no tables: how many, how many seats, which shape. One button makes them all. */
function StartTables({ onMake }: { onMake: (count: number, seats: number, shape: Table["shape"]) => void }) {
  const [count, setCount] = useState(10);
  const [seats, setSeats] = useState(DEFAULT_TABLE_SEATS);
  const [shape, setShape] = useState<Table["shape"]>("round");
  return (
    <div className="grid items-end gap-5 rounded-xl bg-young p-5 text-[#12392a] sm:grid-cols-3 md:p-7">
      <p className="font-ceremony text-heading leading-tight sm:col-span-3">How is the hall laid out?</p>
      <Field label="How many tables?">
        <NumberField label="How many tables?" value={count} onValueChange={setCount} min={1} max={MAX_TABLES} />
      </Field>
      <Field label="Seats at each table">
        <NumberField label="Seats at each table" value={seats} onValueChange={setSeats} min={MIN_TABLE_SEATS} max={MAX_TABLE_SEATS} />
      </Field>
      <Field label="Shape">
        <SegmentedControl
          aria-label="Shape"
          value={shape}
          onValueChange={(v) => setShape(v === "long" ? "long" : "round")}
          options={[
            { value: "round", label: "Round" },
            { value: "long", label: "Long" },
          ]}
        />
      </Field>
      <Button size="lg" className="sm:col-span-3 sm:justify-self-start" onClick={() => onMake(count, seats, shape)}>
        Make {count} {count === 1 ? "table" : "tables"}
      </Button>
    </div>
  );
}

/** Edits one table's name, seats and shape. Saved together on Done, so a half-typed name never reaches the server. */
function TableForm({ table, tables, seated, onSave, onClose }: { table: Table; tables: Table[]; seated: PartyView[]; onSave: (tables: Table[]) => Promise<boolean>; onClose: () => void }) {
  const [name, setName] = useState(table.label);
  const [seats, setSeats] = useState(table.seats);
  const [shape, setShape] = useState<Table["shape"]>(table.shape);
  const next = tables.map((t) => (t.id === table.id ? { ...t, label: name.trim(), seats, shape } : t));
  const problem = name.trim() === "" ? "Name the table." : tablesProblem(next);

  return (
    <DialogContent
      title="Edit table"
      size="sm"
      footer={
        <>
          {seated.length === 0 ? (
            <Button variant="secondary" onClick={() => { void onSave(tables.filter((t) => t.id !== table.id)); onClose(); }}>
              Remove table
            </Button>
          ) : null}
          <Button
            disabled={problem !== null}
            onClick={() => {
              void onSave(next);
              onClose();
            }}
          >
            Done
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        <Field label="Name" error={problem ?? undefined}>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </Field>
        <Field label="Seats">
          <NumberField label="Seats" value={seats} onValueChange={setSeats} min={MIN_TABLE_SEATS} max={MAX_TABLE_SEATS} />
        </Field>
        <Field label="Shape">
          <SegmentedControl
            aria-label="Shape"
            value={shape}
            onValueChange={(v) => setShape(v === "long" ? "long" : "round")}
            options={[
              { value: "round", label: "Round" },
              { value: "long", label: "Long" },
            ]}
          />
        </Field>
      </div>
    </DialogContent>
  );
}

/** The seating plan for the wedding. Tap or drag a family onto a table; tap a table to open it and see who is there. */
export function FloorPlan({ eventId }: { eventId: string }) {
  const tablesQuery = useTables(eventId);
  const parties = useParties(eventId);
  const save = useSaveTables(eventId);
  const move = useMoveGuests(eventId);
  const [picked, setPicked] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** Set just after a drag ends, so the click that follows the release does not also count as a tap. */
  const justDragged = useRef(false);

  const tables = tablesQuery.data;
  const guests = useMemo(() => parties.data ?? [], [parties.data]);

  const seatedBy = useMemo(() => {
    const map = new Map<string, PartyView[]>();
    for (const p of guests) {
      if (!p.seatLabel || p.revoked) continue;
      const key = labelKey(p.seatLabel);
      map.set(key, [...(map.get(key) ?? []), p]);
    }
    return map;
  }, [guests]);

  const unseated = guests.filter((p) => !p.seatLabel && !p.revoked && p.rsvp !== "no");
  const plan = useMemo(() => (tables && parties.data ? autoSeat(tables, parties.data) : null), [tables, parties.data]);

  if (tablesQuery.isError && !tables) {
    return <EmptyState title="Couldn't load the tables" description="Check your connection and try again." action={<Button variant="secondary" onClick={() => void tablesQuery.refetch()}>Try again</Button>} />;
  }
  if (!tables || !plan) return <Skeleton className="h-44 w-full" />;

  const editing = editingId === null ? null : (tables.find((t) => t.id === editingId) ?? null);
  const selected = selectedId === null ? null : (tables.find((t) => t.id === selectedId) ?? null);
  const dragged = drag === null ? null : (guests.find((p) => p.id === drag.partyId) ?? null);

  const seatAll = async () => {
    const before = await move(plan.placed.map(({ partyId, label }) => ({ id: partyId, label })));
    if (!before) return;
    const count = plan.placed.length;
    toast.success(count === 1 ? "Seated 1 family" : `Seated ${count} families`, {
      description: plan.leftOut.length > 0 ? `${plan.leftOut.length} didn't fit. Add a table or make one bigger.` : undefined,
      action: { label: "Undo", onClick: () => void move(before) },
    });
  };

  const addTable = () => {
    const last = tables.at(-1);
    void save([...tables, { id: crypto.randomUUID(), label: nextName(tables), seats: last?.seats ?? DEFAULT_TABLE_SEATS, shape: last?.shape ?? "round" }]);
  };

  const makeTables = (count: number, seats: number, shape: Table["shape"]) => {
    void save(Array.from({ length: count }, (_, i) => ({ id: crypto.randomUUID(), label: `Table ${i + 1}`, seats, shape })));
  };

  const tapTable = async (table: Table) => {
    if (picked === null) {
      setSelectedId(selectedId === table.id ? null : table.id);
      return;
    }
    if (await move([{ id: picked, label: table.label }])) setPicked(null);
  };

  const dropOn = async (target: string | null, partyId: string, from: Drag["from"]) => {
    if (target === null) return;
    if (target === TRAY) {
      if (from === "table") await move([{ id: partyId, label: null }]);
      return;
    }
    const table = tables.find((t) => tableTarget(t.id) === target);
    if (!table) return;
    if (await move([{ id: partyId, label: table.label }]) && picked === partyId) setPicked(null);
  };

  /** Pointer drag for mouse and touch. Movement under DRAG_SLOP is left to the chip's click, so taps still work. */
  const startDrag = (event: ReactPointerEvent<HTMLButtonElement>, partyId: string, from: Drag["from"]) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const { pointerId, clientX: startX, clientY: startY } = event;
    let moving = false;
    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onCancel);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!moving) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) < DRAG_SLOP) return;
        moving = true;
      }
      setDrag({ partyId, from, x: e.clientX, y: e.clientY, over: dropAt(e.clientX, e.clientY) });
    };
    const finish = (e: PointerEvent, cancelled: boolean) => {
      if (e.pointerId !== pointerId) return;
      stop();
      if (!moving) return;
      justDragged.current = true;
      setTimeout(() => {
        justDragged.current = false;
      }, 0);
      setDrag(null);
      if (!cancelled) void dropOn(dropAt(e.clientX, e.clientY), partyId, from);
    };
    const onEnd = (e: PointerEvent) => finish(e, false);
    const onCancel = (e: PointerEvent) => finish(e, true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onCancel);
  };

  const incomingFor = (table: Table): Incoming | null => (drag && dragged ? { size: seatsTaken(dragged), over: drag.over === tableTarget(table.id) } : null);

  const atLimit = tables.length >= MAX_TABLES;
  const seatedCount = guests.filter((p) => p.seatLabel && !p.revoked).length;

  return (
    <div className="grid gap-5 print:hidden">
      {/* The families waiting lie above the tables, so carrying one over is a short way. */}
      <div className="-order-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-label text-text-muted">
          {tables.length === 0 ? "No tables yet" : `${tables.length} ${tables.length === 1 ? "table" : "tables"}, ${seatedCount} seated, ${unseated.length} to seat`}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<Plus className="size-5" aria-hidden />} disabled={atLimit} onClick={addTable}>
            Add table
          </Button>
          {plan.placed.length > 0 ? <Button onClick={() => void seatAll()}>Seat everyone</Button> : null}
        </div>
      </div>

      {tables.length === 0 ? (
        <StartTables onMake={makeTables} />
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {tables.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              seated={seatedBy.get(labelKey(table.label)) ?? []}
              picking={picked !== null}
              selected={selectedId === table.id}
              incoming={incomingFor(table)}
              onPress={() => void tapTable(table)}
            />
          ))}
        </div>
      )}

      {selected ? (
        <div className="-order-1">
        <SeatedPanel
          table={selected}
          seated={seatedBy.get(labelKey(selected.label)) ?? []}
          onDragStart={(e, p) => startDrag(e, p.id, "table")}
          onTakeOff={(p) => void move([{ id: p.id, label: null }])}
          onEdit={() => setEditingId(selected.id)}
          onClose={() => setSelectedId(null)}
        />
        </div>
      ) : null}

      {unseated.length > 0 || drag ? (
      <section
        aria-labelledby="not-seated"
        data-drop={TRAY}
        className={cn("grid gap-3 rounded-xl", tables.length > 0 && "-order-1", drag?.over === TRAY && "ring-2 ring-text ring-offset-2 ring-offset-surface")}
      >
        <div className="flex items-center justify-between gap-3">
          <h3 id="not-seated" className="font-semibold">
            Not at a table yet
          </h3>
          {picked !== null ? (
            <Button variant="secondary" size="compact" onClick={() => setPicked(null)}>
              Cancel
            </Button>
          ) : null}
        </div>
        {picked !== null ? (
          <p className="text-label text-text-muted">Now tap a table for {guests.find((p) => p.id === picked)?.displayName}.</p>
        ) : (
          <p className="text-label text-text-muted">{unseated.length > 0 ? (tables.length > 0 ? "Drag a family onto a table, or press them and then a table." : "They get a seat once there are tables.") : "Drop them here to take them off their table."}</p>
        )}
        {unseated.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {unseated.map((p) => (
              <li key={p.id}>
                <FamilyChip
                  party={p}
                  picked={picked === p.id}
                  onPointerDown={(e) => startDrag(e, p.id, "tray")}
                  onClick={() => {
                    if (!justDragged.current) setPicked(picked === p.id ? null : p.id);
                  }}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      ) : null}

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditingId(null); }}>
        {editing ? (
          <TableForm key={editing.id} table={editing} tables={tables} seated={seatedBy.get(labelKey(editing.label)) ?? []} onSave={save} onClose={() => setEditingId(null)} />
        ) : null}
      </Dialog>

      {drag && dragged ? (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border-strong bg-surface px-4 py-2"
          style={{ left: drag.x, top: drag.y }}
        >
          {dragged.displayName}
        </div>
      ) : null}
    </div>
  );
}
