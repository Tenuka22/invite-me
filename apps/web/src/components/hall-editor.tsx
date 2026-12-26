import {
  type Box,
  FLOOR_NAME_MAX,
  type Floor,
  type Hall,
  MAX_FLOORS,
  MAX_PARTS,
  MAX_ROOM_DEPTH,
  MAX_ROOM_WIDTH,
  MAX_THINGS,
  MIN_PART,
  type Part,
  type PlacedHall,
  type PlacedTable,
  STEP_FEET,
  SURFACES,
  THINGS,
  THING_LABEL_MAX,
  THING_SIZE,
  type Side,
  type Thing,
  type ThingKind,
  addBuildingTo,
  addFloorOn,
  boundsOf,
  boxesOn,
  buildingOf,
  buildingsOf,
  doorSpot,
  floorTitle,
  floorsIn,
  freeSpot,
  holds,
  isWhole,
  lineUp,
  nextLabel,
  placeHall,
  tableBox,
  tableSize,
  tablesFor,
  thingBox,
} from "@invite-me/api/invites/hall";
import {
  MAX_TABLES,
  MAX_TABLE_SEATS,
  MIN_TABLE_SEATS,
  TABLE_SHAPES,
  type Table,
} from "@invite-me/api/invites/seating";
import type { PartyView } from "@invite-me/api/invites/store";
import {
  Button,
  Dialog,
  DialogContent,
  Input,
  NumberField,
  SegmentedControl,
  Select,
  buttonStyles,
} from "@invite-me/ui/components";
import { WIDE, useMediaQuery } from "@invite-me/ui/lib/hooks/use-media-query";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Copy,
  Maximize,
  Minus,
  Plus,
  RotateCw,
  Rows3,
  SlidersHorizontal,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  Suspense,
  lazy,
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { COUNT_FROM } from "@/components/hall-view";
import {
  FloorDrawing,
  type Lifted,
  MEASURED,
  SurfaceSwatch,
  THING_LABELS,
  TablePicture,
  ThingPicture,
  feet,
  placeAt,
  thingName,
} from "@/components/hall-drawing";
import { TableName } from "@/components/table-name";
import { peopleCount, seatCount } from "@/lib/guest-labels";
import { HOLD_MS, type Point, SLOP, carry } from "@/lib/carry";
import { freeWords, seatingOf, usualTable } from "@/lib/hall-seats";
import type { useHallChanges } from "@/lib/use-tables";
import { orpc } from "@/utils/orpc";

/** Only fetched when somebody looks at the venue in 3D. */
import {
  BuildingStack,
  FloorOutline,
  neighbourOf,
  partsOn,
  sameWalls,
} from "@/components/building-stack";

const VenueEditor = lazy(() => import("@/components/venue/venue-editor"));

const SHAPE_LABELS: Record<Table["shape"], string> = {
  round: "Round",
  square: "Square",
  long: "Long",
};
const SURFACE_LABELS: Record<Floor["surface"], string> = {
  wood: "Wood",
  carpet: "Carpet",
  tiles: "Tiles",
  grass: "Garden",
};
const SIDES: readonly Side[] = ["top", "right", "bottom", "left"];
const SIDE_WORDS: Record<Side, string> = {
  top: "at the top",
  right: "on the right",
  bottom: "at the bottom",
  left: "on the left",
};
/** How far a new section of the room reaches out. */
const SECTION = 4;

/** The longest stretch of a part's side that is an outside wall, from the part's corner, or null when there is none. */
function openWall(
  parts: readonly Part[],
  part: Part,
  side: Side,
): { from: number; length: number } | null {
  const flat = side === "top" || side === "bottom";
  const covered = (n: number) => {
    const x = flat ? part.x + n : side === "left" ? part.x - 1 : part.x + part.w;
    const y = flat ? (side === "top" ? part.y - 1 : part.y + part.h) : part.y + n;
    return parts.some((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);
  };
  let best = { from: 0, length: 0 };
  for (let n = 0, from = 0; n < (flat ? part.w : part.h); n++) {
    if (covered(n)) from = n + 1;
    else if (n + 1 - from > best.length) best = { from, length: n + 1 - from };
  }
  return best.length >= MIN_PART ? best : null;
}
/** A point along a side of a part, `out` steps outside it. */
const onSide = (part: Box, side: Side, along: number, out: number): Point =>
  side === "top"
    ? { x: part.x + along, y: part.y - out }
    : side === "bottom"
      ? { x: part.x + along, y: part.y + part.h + out }
      : side === "left"
        ? { x: part.x - out, y: part.y + along }
        : { x: part.x + part.w + out, y: part.y + along };
const canStand = (parts: readonly Part[]) => {
  const { w, h } = boundsOf({ parts });
  return w <= MAX_ROOM_WIDTH && h <= MAX_ROOM_DEPTH && isWhole(parts);
};

/** Room for measurements and names around the walls, on the sheet that is moved about. */
const PAD = 3;
const MOST_ZOOM = 200;
const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const many = (n: number, one: string) => (n === 1 ? `1 ${one}` : `${n} ${one}s`);

/** Room over the plan for the switch between tables and walls, in pixels. */
const ABOVE = 92;
/** How much of the room always stays in sight, and how near the edge a carried thing makes the plan follow. */
const [IN_SIGHT, NEAR_EDGE] = [260, 44];

/** Where the drawing is on screen: pixels to a step, and where the floor's corner falls. */
type View = { k: number; x: number; y: number };
/** What the palette adds: a table of a shape, or a thing. */
type NewItem = { shape: Table["shape"] } | { kind: ThingKind };
type Gesture =
  | {
      type: "press";
      from: Point;
      view: View;
      hit: string | null;
      wall: { part: string; side: Side } | null;
      grip: boolean;
      part: string | null;
      finger: boolean;
      /** The middle or right button: it only slides the plan. */
      slides: boolean;
      /** Where the pointer is now. */
      at: Point;
      held: boolean;
      moving: "item" | "grip" | "wall" | "part" | "view" | null;
      timer?: ReturnType<typeof setTimeout>;
    }
  | { type: "pinch"; view: View; middle: Point; apart: number };

/** The hall to change: a floor plan over the whole window. Drag things in and around; everything saves by itself. */
export function HallEditor({
  eventId,
  hall: saved,
  parties,
  wedding,
  changes: { change, undo, said },
}: {
  eventId: string;
  hall: Hall;
  parties: PartyView[];
  /** Offers what only a wedding has. */ wedding: boolean;
  changes: ReturnType<typeof useHallChanges>;
}) {
  const queryClient = useQueryClient();
  const wide = useMediaQuery(WIDE);
  const hall = useMemo(() => placeHall(saved), [saved]);
  const { seated, waiting, people } = useMemo(
    () => seatingOf(hall.tables, parties),
    [hall, parties],
  );
  const taken = useMemo(() => new Map(seated.map((s) => [s.table.id, s.taken])), [seated]);
  const like = useMemo(() => usualTable(hall.tables), [hall]);
  const missing = useMemo(
    () => tablesFor(hall.tables, parties, like).slice(hall.tables.length),
    [hall, parties, like],
  );

  const [mode, setMode] = useState<"plan" | "venue">("plan");
  const [floorId, setFloorId] = useState(hall.floors[0]!.id);
  const [selected, setSelected] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [lifted, setLifted] = useState<Lifted | null>(null);
  /** The floor as it is being pulled into shape, before it is let go. */
  const [draft, setDraft] = useState<Floor | null>(null);
  const [sheet, setSheet] = useState<"add" | "floor" | "chosen" | null>(null);
  /** One moves what stands in the room, or the walls round it. Never both, so neither is in the way. */
  const [work, setWork] = useState<"things" | "walls">("things");

  const floor = hall.floors.find((f) => f.id === floorId) ?? hall.floors[0]!;
  const building = buildingOf(hall, floor);
  const floors = floorsIn(hall, building.id);
  const tables = hall.tables.filter((t) => t.floor === floor.id);
  const table = tables.find((t) => t.id === selected) ?? null;
  const thing = floor.things.find((t) => t.id === selected) ?? null;
  const part =
    work === "walls" && floor.parts.length > 1
      ? (floor.parts.find((p) => p.id === selected) ?? null)
      : null;
  const items: (Box & { id: string })[] = [
    ...floor.things.map((t) => ({ id: t.id, ...thingBox(t) })),
    ...tables.map((t) => ({ id: t.id, ...tableBox(t) })),
  ];

  /* ------------------------------------------------------------ the window onto the floor */

  const frame = useRef<HTMLDivElement>(null);
  /** The sheet the hall is drawn on. Sliding it about moves the finished picture, nothing is drawn again. */
  const sheetOf = useRef<HTMLDivElement>(null);
  /** What the panels leave free. The whole floor is fitted in here, while the paper runs on under them. */
  const free = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Box>({ x: 0, y: 0, w: 0, h: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const { x, y, width, height } = free.current!.getBoundingClientRect();
      setSize({ x, y, w: width, h: height });
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(free.current!);
    return () => sizes.disconnect();
  }, []);
  const all = useMemo(() => boundsOf(floor), [floor]);
  const whole = useMemo((): View => {
    const k = Math.max(
      6,
      Math.min(110, size.w / (all.w + 2 * MEASURED), (size.h - ABOVE) / (all.h + 2 * MEASURED)),
    );
    return {
      k,
      x: size.x + (size.w - all.w * k) / 2 - all.x * k,
      y: size.y + ABOVE + (size.h - ABOVE - all.h * k) / 2 - all.y * k,
    };
  }, [size, all]);
  /** Null shows the whole floor, whatever size it or the window gets. */
  const [moved, setView] = useState<View | null>(null);
  const view = moved ?? whole;
  /** Where the sheet is this moment: ahead of `view` while it slides. */
  const live = useRef(view);
  useLayoutEffect(() => {
    live.current = view;
  }, [view]);
  const glass = useRef<SVGRectElement>(null);
  /** The same view, with the room never further off than its edge. */
  const inSight = ({ k, x, y }: View): View => {
    const [mx, my] = [Math.min(IN_SIGHT, size.w / 3), Math.min(IN_SIGHT, size.h / 3)];
    return {
      k,
      x: clamp(x, size.x + mx - (all.x + all.w) * k, size.x + size.w - mx - all.x * k),
      y: clamp(y, size.y + my - (all.y + all.h) * k, size.y + size.h - my - all.y * k),
    };
  };
  const slide = (to: View) => {
    const next = inSight(to);
    live.current = next;
    const seen = seenIn(next, size);
    for (const [name, value] of Object.entries({
      x: seen.x,
      y: seen.y,
      width: seen.w,
      height: seen.h,
    }))
      glass.current?.setAttribute(name, String(value));
    sheetOf.current!.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.k / view.k})`;
    const { style } = frame.current!;
    style.setProperty("--k", `${next.k}px`);
    style.setProperty("--x", `${next.x}px`);
    style.setProperty("--y", `${next.y}px`);
  };

  const zoomAt = (from: View, middle: Point, by: number, to = middle): View => {
    const k = clamp(from.k * by, whole.k * 0.6, MOST_ZOOM);
    return {
      k,
      x: to.x - ((middle.x - from.x) * k) / from.k,
      y: to.y - ((middle.y - from.y) * k) / from.k,
    };
  };
  const middle = { x: size.x + size.w / 2, y: size.y + size.h / 2 };
  const zoom = (by: number, at = middle) => setView(inSight(zoomAt(view, at, by)));
  const zoomedIn = view.k > whole.k * 1.15;
  const lookAt = (point: Point) =>
    slide({ ...live.current, x: middle.x - point.x * view.k, y: middle.y - point.y * view.k });

  // The listener is not passive, so the page itself never zooms.
  const wheel = useRef<(event: WheelEvent) => void>(() => {});
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** A mouse wheel zooms, as on a map. Two fingers on a touchpad slide. Decided once for a whole turn. */
  const wheels = useRef<boolean | null>(null);
  wheel.current = (event) => {
    event.preventDefault();
    const from = live.current;
    const notches = Math.abs((event as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0);
    wheels.current ??= event.deltaX === 0 && notches >= 120 && notches % 120 === 0;
    const pinched = event.ctrlKey || event.metaKey;
    slide(
      pinched || (wheels.current && !event.shiftKey)
        ? zoomAt(
            from,
            { x: event.clientX, y: event.clientY },
            wheels.current ? (event.deltaY > 0 ? 1 / 1.2 : 1.2) : Math.exp(-event.deltaY / 240),
          )
        : { ...from, x: from.x - event.deltaX, y: from.y - event.deltaY },
    );
    // Drawn sharp again once the wheel rests.
    clearTimeout(rest.current);
    rest.current = setTimeout(() => {
      wheels.current = null;
      setView(live.current);
    }, 120);
  };
  useEffect(() => {
    const element = frame.current!;
    const listen = (event: WheelEvent) => wheel.current(event);
    element.addEventListener("wheel", listen, { passive: false });
    return () => {
      element.removeEventListener("wheel", listen);
      clearTimeout(rest.current);
    };
  }, []);

  /** A point in the window as steps from the floor's corner. */
  const onFloor = (point: Point): Point => ({
    x: (point.x - live.current.x) / live.current.k,
    y: (point.y - live.current.y) / live.current.k,
  });

  /* ------------------------------------------------------------ changes */

  /** The hall as it is this moment, which may be newer than what this render was drawn from. */
  const now = (): PlacedHall =>
    placeHall(
      queryClient.getQueryData<Hall>(orpc.tables.hall.queryKey({ input: { eventId } })) ?? saved,
    );
  /** `last` is what was touched: when two things are in each other's way, it steps aside. */
  const save = (next: Hall, said: string, { tag, last }: { tag?: string; last?: string } = {}) =>
    void change({ hall: placeHall(next, last), said, tag });

  const editFloor = (patch: Partial<Floor>, said: string, tag?: string) => {
    const next = now();
    save(
      { ...next, floors: next.floors.map((f) => (f.id === floor.id ? { ...f, ...patch } : f)) },
      said,
      { tag },
    );
  };
  const editTable = (id: string, patch: Partial<Table>, said: string, tag?: string) => {
    const next = now();
    save(
      { ...next, tables: next.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)) },
      said,
      { tag, last: id },
    );
  };
  const editThing = (id: string, patch: Partial<Thing>, said: string, tag?: string) => {
    const next = now();
    save(
      {
        ...next,
        floors: next.floors.map((f) =>
          f.id === floor.id
            ? { ...f, things: f.things.map((t) => (t.id === id ? { ...t, ...patch } : t)) }
            : f,
        ),
      },
      said,
      { tag },
    );
  };

  const remove = (id: string) => {
    const next = now();
    const gone = next.tables.find((t) => t.id === id);
    const there = gone ? (seated.find((s) => s.table.id === id)?.guests.length ?? 0) : 0;
    const name = gone?.label ?? thingName(floor.things.find((t) => t.id === id)!);
    save(
      {
        ...next,
        floors: next.floors.map((f) =>
          f.id === floor.id ? { ...f, things: f.things.filter((t) => t.id !== id) } : f,
        ),
        tables: next.tables.filter((t) => t.id !== id),
      },
      `Removed ${name}.${there > 0 ? ` ${there === 1 ? "1 family needs" : `${there} families need`} a table again.` : ""}`,
    );
    setSelected(null);
    setSheet(null);
  };

  /** Where something of this size would come down: doors in the nearest wall, the rest at the nearest free spot. */
  const landing = (kind: ThingKind | null, box: Box, but?: string): Box | null => {
    const others = boxesOn(hall, floor.id, but);
    if (kind === "entrance")
      return doorSpot(
        floor,
        { x: box.x + box.w / 2, y: box.y + box.h / 2 },
        Math.max(box.w, box.h),
        others,
      );
    const spot = freeSpot(floor, { ...box, x: Math.round(box.x), y: Math.round(box.y) }, others);
    return spot && { w: box.w, h: box.h, ...spot };
  };

  const newSize = (item: NewItem) =>
    "kind" in item ? THING_SIZE[item.kind] : tableSize({ shape: item.shape, seats: like.seats });
  /** Adds something around a point of the floor. Without one it goes to the middle of what is on screen. */
  const add = (item: NewItem, around?: Point) => {
    const next = now();
    const its = newSize(item);
    const middle = {
      x: clamp((size.x + size.w / 2 - view.x) / view.k, 0, all.w),
      y: clamp((size.y + size.h / 2 - view.y) / view.k, 0, all.h),
    };
    const kind = "kind" in item ? item.kind : null;
    // Each new entrance starts in the middle of the next wall round.
    const walls = [
      { x: all.w / 2, y: all.h },
      { x: 0, y: all.h / 2 },
      { x: all.w, y: all.h / 2 },
      { x: all.w / 2, y: 0 },
    ];
    const doors = floor.things.filter((t) => t.kind === "entrance").length;
    const wanted =
      around ??
      (kind === "entrance"
        ? walls[doors % walls.length]!
        : kind === "stage"
          ? { x: all.w / 2, y: its.h / 2 }
          : middle);
    const spot = landing(kind, { x: wanted.x - its.w / 2, y: wanted.y - its.h / 2, ...its }) ?? {
      x: 0,
      y: all.h - its.h,
      ...its,
    };
    const id = crypto.randomUUID();
    if (kind)
      save(
        {
          ...next,
          floors: next.floors.map((f) =>
            f.id === floor.id
              ? { ...f, things: [...f.things, { id, kind, ...thingBox(spot) }] }
              : f,
          ),
        },
        `Added: ${THING_LABELS[kind].toLowerCase()}.`,
      );
    else {
      const label = nextLabel(next.tables);
      save(
        {
          ...next,
          tables: [
            ...next.tables,
            {
              id,
              label,
              seats: like.seats,
              shape: (item as { shape: Table["shape"] }).shape,
              floor: floor.id,
              x: spot.x,
              y: spot.y,
            },
          ],
        },
        `Added ${label}.`,
        { last: id },
      );
    }
    setSheet(null);
    setWork("things");
    setSelected(id);
  };
  const copy = () => {
    const next = now();
    const id = crypto.randomUUID();
    if (table) {
      const label = nextLabel(next.tables);
      const spot = landing(null, { ...tableBox(table), x: table.x + tableSize(table).w }) ?? table;
      save(
        { ...next, tables: [...next.tables, { ...table, id, label, x: spot.x, y: spot.y }] },
        `Added ${label}.`,
        { last: id },
      );
    } else if (thing) {
      const spot = landing(thing.kind, { ...thingBox(thing), x: thing.x + thing.w }) ?? thing;
      save(
        {
          ...next,
          floors: next.floors.map((f) =>
            f.id === floor.id
              ? { ...f, things: [...f.things, { ...thing, id, ...thingBox(spot) }] }
              : f,
          ),
        },
        `Added another ${thingName(thing).toLowerCase()}.`,
      );
    }
    setSheet(null);
    setSelected(id);
  };
  const setOut = () => {
    const next = now();
    // Around what already stands; into an empty hall they go in rows, in a room big enough.
    save(
      {
        ...next,
        tables: [
          ...next.tables,
          ...missing.map((t) => (next.tables.length > 0 ? { ...t, floor: floor.id } : t)),
        ],
      },
      `Added ${many(missing.length, "table")}.`,
    );
  };
  const lineTables = () => {
    const next = now();
    const made = lineUp(
      next.floors.find((f) => f.id === floor.id)!,
      next.tables.filter((t) => t.floor === floor.id),
    );
    const placed = new Map(made.tables.map((t) => [t.id, t]));
    save(
      {
        ...next,
        floors: next.floors.map((f) => (f.id === floor.id ? made.floor : f)),
        tables: next.tables.map((t) => placed.get(t.id) ?? t),
      },
      "Lined the tables up.",
    );
    setSelected(null);
  };
  /** The hall with other walls round this floor. What stood on a section that moved goes with it. */
  const reshaped = (next: PlacedHall, parts: Part[]): Hall => {
    /** What stands against a wall that was pulled stays against it. */
    const withWall = (item: Thing): Thing => {
      for (const old of floor.parts) {
        const to = parts.find((p) => p.id === old.id);
        if (!to || (old.w === to.w && old.h === to.h)) continue;
        const across = item.y < old.y + old.h && old.y < item.y + item.h;
        const down = item.x < old.x + old.w && old.x < item.x + item.w;
        if (across && item.x === old.x && to.x !== old.x) return { ...item, x: to.x };
        if (across && item.x + item.w === old.x + old.w && to.x + to.w !== old.x + old.w)
          return { ...item, x: to.x + to.w - item.w };
        if (down && item.y === old.y && to.y !== old.y) return { ...item, y: to.y };
        if (down && item.y + item.h === old.y + old.h && to.y + to.h !== old.y + old.h)
          return { ...item, y: to.y + to.h - item.h };
      }
      return item;
    };
    const shifted = parts.find((p) =>
      floor.parts.some(
        (old) =>
          old.id === p.id && old.w === p.w && old.h === p.h && (old.x !== p.x || old.y !== p.y),
      ),
    );
    const old = floor.parts.find((p) => p.id === shifted?.id);
    const rest = floor.parts.filter((p) => p !== old);
    const along = <T extends Point>(item: T, box: Box): T => {
      if (!old || !shifted) return item;
      const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
      const inside = (p: Box) => cx > p.x && cx < p.x + p.w && cy > p.y && cy < p.y + p.h;
      return inside(old) && !rest.some(inside)
        ? { ...item, x: item.x + shifted.x - old.x, y: item.y + shifted.y - old.y }
        : item;
    };
    return {
      ...next,
      floors: next.floors.map((f) =>
        f.id === floor.id ? { ...f, parts, things: f.things.map((t) => withWall(along(t, t))) } : f,
      ),
      tables: next.tables.map((t) => (t.floor === floor.id ? along(t, tableBox(t)) : t)),
    };
  };
  const reshape = (parts: Part[], said: string, tag?: string) =>
    save(reshaped(now(), parts), said, { tag });
  /** Whether these walls can stand, with everything in them. A room that only gets bigger always can. */
  const fits = (parts: Part[]) => {
    if (!canStand(parts)) return false;
    const wanted = boundsOf({ parts });
    return (wanted.w >= all.w && wanted.h >= all.h) || holds(reshaped(hall, parts), floor.id);
  };
  const extend = (from: Part, side: Side) => {
    const open = openWall(floor.parts, from, side);
    if (!open) return;
    const long = Math.min(open.length, Math.max(SECTION, Math.round(open.length / 2)));
    const start = open.from + Math.floor((open.length - long) / 2);
    const flat = side === "top" || side === "bottom";
    const corner = onSide(from, side, start, side === "top" || side === "left" ? SECTION : 0);
    const made: Part = {
      id: crypto.randomUUID(),
      ...corner,
      w: flat ? long : SECTION,
      h: flat ? SECTION : long,
    };
    const parts = [...floor.parts, made];
    if (!canStand(parts)) return;
    reshape(parts, `Extended the room ${SIDE_WORDS[side]}. Pull its walls to change it.`);
    setWork("walls");
    setSelected(made.id);
  };
  const tooSmall = () =>
    void toast.info("What stands here needs this much room", {
      description: "Move or remove a table first, then pull the wall in.",
    });
  const resizePart = (id: string, patch: Partial<Box>) => {
    const parts = floor.parts.map((p) => (p.id === id ? { ...p, ...patch } : p));
    if (!canStand(parts)) return;
    if (!fits(parts)) return tooSmall();
    const { w, h } = parts.find((p) => p.id === id)!;
    reshape(parts, `${feet(w)} by ${feet(h)} feet.`, `part:${id}`);
  };

  /** Gives this floor the walls of the one below or above, right over or under it. */
  const copyWalls = (from: Floor) => {
    const parts = partsOn(from, floor).map((p) => ({ ...p, id: crypto.randomUUID() }));
    if (!fits(parts)) return tooSmall();
    reshape(parts, `It has the same walls as ${from.name} now.`);
  };
  const openFloor = (id: string) => {
    setFloorId(id);
    setSelected(null);
    setView(null);
  };
  const addFloor = () => {
    const next = now();
    const { hall: taller, floor: made } = addFloorOn(next, building.id);
    save(taller, `Added ${made.name}, with stairs up to it.`);
    openFloor(made.id);
  };
  const addBuilding = () => {
    const { hall: larger, building: made, floor: room } = addBuildingTo(now());
    save(larger, `Added ${made.name}. See where it stands in Venue in 3D.`);
    openFloor(room.id);
  };
  const removeFloor = () => {
    const next = now();
    const floors = next.floors.filter((f) => f.id !== floor.id);
    const to = floorsIn(next, building.id).find((f) => f.id !== floor.id)!;
    // What is the lowest floor now needs a way in.
    const lowest = floors.find((f) => buildingOf(next, f).id === building.id)!;
    if (!lowest.things.some((t) => t.kind === "entrance")) {
      const { x, y, w, h } = boundsOf(lowest);
      floors[floors.indexOf(lowest)] = {
        ...lowest,
        things: [
          ...lowest.things,
          {
            id: crypto.randomUUID(),
            kind: "entrance",
            x: x + Math.floor(w / 2) - 1,
            y: y + h - 1,
            w: 2,
            h: 1,
          },
        ],
      };
    }
    // Its tables keep their guests, and stand on another floor from now on.
    save(
      {
        ...next,
        floors,
        tables: next.tables.map((t) =>
          t.floor === floor.id ? { ...t, floor: to.id, x: undefined, y: undefined } : t,
        ),
      },
      `Removed ${floor.name}.${tables.length > 0 ? ` Its ${many(tables.length, "table")} went to ${to.name}.` : ""}`,
    );
    openFloor(to.id);
    setSheet(null);
  };

  /* ------------------------------------------------------------ pointer and touch */

  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);

  const drop = () => {
    if (gesture.current?.type === "press") clearTimeout(gesture.current.timer);
    gesture.current = null;
    setLifted(null);
    setDraft(null);
  };
  const itemElement = (id: string) =>
    sheetOf.current?.querySelector<SVGGElement>(`[data-item="${CSS.escape(id)}"]`);
  /** Where a carried thing would land, only worked out again when it is over another step of the grid. */
  const over = useRef("");
  const showLanding = (id: string, kind: ThingKind | null, floating: Box, but?: string) => {
    const at = `${Math.round(floating.x)},${Math.round(floating.y)}`;
    if (at === over.current) return;
    over.current = at;
    setLifted({ id, land: landing(kind, floating, but) });
  };
  /** Moves the thing itself with the pointer, without drawing the hall again. */
  const lift = (id: string, by: Point) => {
    const box = items.find((i) => i.id === id);
    if (!box) return;
    const floating = { ...box, x: box.x + by.x, y: box.y + by.y };
    showLanding(id, floor.things.find((t) => t.id === id)?.kind ?? null, floating, id);
    itemElement(id)!.style.transform = placeAt(floating);
  };
  const partAt = (point: Point) =>
    [...floor.parts]
      .reverse()
      .find((p) => point.x >= p.x && point.x < p.x + p.w && point.y >= p.y && point.y < p.y + p.h)
      ?.id ?? null;

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const slides = event.button !== 0;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    event.currentTarget.setPointerCapture(event.pointerId);
    clearTimeout(rest.current);
    over.current = "";
    asked.current = { parts: "", fits: false };
    if (pointers.current.size === 2) {
      drop();
      const [a, b] = [...pointers.current.values()] as [Point, Point];
      gesture.current = {
        type: "pinch",
        view: live.current,
        middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        apart: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      };
      return;
    }
    const target = event.target as Element;
    const hit =
      slides || work === "walls"
        ? null
        : (target.closest("[data-item]")?.getAttribute("data-item") ?? null);
    const wall = target.closest("[data-wall]")?.getAttribute("data-wall")?.split(" ") as
      | [string, Side]
      | undefined;
    const finger = event.pointerType !== "mouse";
    const press: Gesture = {
      type: "press",
      from: point,
      view: live.current,
      hit,
      wall: wall && !slides ? { part: wall[0], side: wall[1] } : null,
      grip: !slides && target.closest("[data-grip]") !== null,
      part: slides || work === "things" ? null : partAt(onFloor(point)),
      finger,
      slides,
      at: point,
      held: false,
      moving: null,
    };
    // A finger slides the floor about, unless it rests on something first or that is already chosen.
    if (finger && hit && hit !== selected) {
      press.timer = setTimeout(() => {
        press.held = true;
        navigator.vibrate?.(8);
        lift(hit, { x: 0, y: 0 });
      }, HOLD_MS);
    }
    gesture.current = press;
  };

  /** How far something has been carried, in steps, wherever the plan has slid to meanwhile. */
  const carried = (g: Gesture & { type: "press" }): Point => ({
    x: (g.at.x - g.from.x - live.current.x + g.view.x) / g.view.k,
    y: (g.at.y - g.from.y - live.current.y + g.view.y) / g.view.k,
  });
  /** Held near the edge, what one carries takes the plan along, as long as there is more room that way. */
  const following = useRef(0);
  const follow = () => {
    const g = gesture.current;
    following.current = 0;
    if (g?.type !== "press" || g.moving !== "item") return;
    const { k, x, y } = live.current;
    const push = (at: number, from: number, long: number, start: number, end: number) =>
      at < from + NEAR_EDGE && start < from + NEAR_EDGE
        ? 7
        : at > from + long - NEAR_EDGE && end > from + long - NEAR_EDGE
          ? -7
          : 0;
    const px = push(g.at.x, size.x, size.w, x + all.x * k, x + (all.x + all.w) * k);
    const py = push(g.at.y, size.y, size.h, y + all.y * k, y + (all.y + all.h) * k);
    if (px === 0 && py === 0) return;
    slide({ k, x: x + px, y: y + py });
    lift(g.hit!, carried(g));
    following.current = requestAnimationFrame(follow);
  };
  useEffect(() => () => cancelAnimationFrame(following.current), []);

  /** Only worked out again when a wall is over another step of the grid. */
  const asked = useRef({ parts: "", fits: false });
  const canPull = (parts: Part[]) => {
    const key = JSON.stringify(parts);
    if (asked.current.parts !== key) asked.current = { parts: key, fits: fits(parts) };
    return asked.current.fits;
  };
  const shape = (next: Floor) =>
    setDraft((was) =>
      JSON.stringify([was?.parts, was?.things]) === JSON.stringify([next.parts, next.things])
        ? was
        : next,
    );

  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    const g = gesture.current;
    if (!g) return;
    if (g.type === "pinch") {
      const [a, b] = [...pointers.current.values()] as [Point, Point];
      if (b)
        slide(
          zoomAt(g.view, g.middle, Math.hypot(a.x - b.x, a.y - b.y) / g.apart, {
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
          }),
        );
      return;
    }
    g.at = point;
    const [dx, dy] = [point.x - g.from.x, point.y - g.from.y];
    if (g.moving === null) {
      if (!g.held && Math.hypot(dx, dy) < (g.finger ? SLOP.finger : SLOP.mouse)) return;
      clearTimeout(g.timer);
      g.moving = g.wall
        ? "wall"
        : g.grip
          ? "grip"
          : g.hit && (!g.finger || g.held || g.hit === selected)
            ? "item"
            : g.part !== null && g.part === part?.id
              ? "part"
              : "view";
    }
    const by = carried(g);
    if (g.moving === "view") slide({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    else if (g.moving === "item") {
      lift(g.hit!, by);
      if (following.current === 0) follow();
    } else if (g.moving === "grip" && thing) {
      const w = clamp(Math.round(thing.w + by.x), 1, all.x + all.w - thing.x);
      const h = clamp(Math.round(thing.h + by.y), 1, all.y + all.h - thing.y);
      shape({
        ...floor,
        things: floor.things.map((t) => (t.id === thing.id ? { ...t, w, h } : t)),
      });
    } else if (g.moving === "wall") {
      const { part: id, side } = g.wall!;
      const old = floor.parts.find((p) => p.id === id)!;
      const [x, y] = [Math.round(by.x), Math.round(by.y)];
      const w = Math.max(
        MIN_PART,
        side === "right" ? old.w + x : side === "left" ? old.w - x : old.w,
      );
      const h = Math.max(
        MIN_PART,
        side === "bottom" ? old.h + y : side === "top" ? old.h - y : old.h,
      );
      const next = {
        ...old,
        w,
        h,
        x: side === "left" ? old.x + old.w - w : old.x,
        y: side === "top" ? old.y + old.h - h : old.y,
      };
      const parts = floor.parts.map((p) => (p === old ? next : p));
      // A wall stops where the room would fall apart, get too big, or no longer hold what stands in it.
      if (canPull(parts)) shape({ ...floor, parts });
    } else if (g.moving === "part") {
      const parts = floor.parts.map((p) =>
        p.id === g.part ? { ...p, x: p.x + Math.round(by.x), y: p.y + Math.round(by.y) } : p,
      );
      if (canPull(parts)) shape({ ...floor, parts });
    }
  };

  const pointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    const g = gesture.current;
    if (live.current !== view) setView(live.current);
    // The finger left over from a pinch does nothing.
    if (g?.type !== "press") return drop();
    const before = items.find((i) => i.id === g.hit);
    const land = event.type === "pointercancel" ? null : lifted?.land;
    // It settles where it lands at once; the change behind it follows.
    if ((g.moving === "item" || g.held) && before)
      itemElement(before.id)!.style.transform = placeAt(land ?? before);
    if (event.type === "pointercancel") return drop();
    if (g.moving === "item" && before && land) {
      const moving = hall.tables.find((t) => t.id === before.id);
      if (land.x !== before.x || land.y !== before.y) {
        if (moving)
          editTable(
            moving.id,
            { floor: floor.id, x: land.x, y: land.y },
            `Moved ${moving.label}.`,
            `move:${moving.id}`,
          );
        else
          editThing(
            before.id,
            thingBox(land),
            `Moved: ${thingName(floor.things.find((t) => t.id === before.id)!).toLowerCase()}.`,
            `move:${before.id}`,
          );
      }
      setSelected(before.id);
    } else if (g.moving === "grip" && draft && thing) {
      const { w, h } = draft.things.find((t) => t.id === thing.id)!;
      editThing(
        thing.id,
        { w, h },
        `${thingName(thing)} is ${feet(w)} by ${feet(h)} feet.`,
        `size:${thing.id}`,
      );
    } else if ((g.moving === "wall" || g.moving === "part") && draft) {
      const { w, h } = boundsOf(draft);
      reshape(
        draft.parts,
        g.moving === "part"
          ? "Moved a part of the room."
          : `The room is ${feet(w)} by ${feet(h)} feet.`,
      );
    } else if (g.moving === null && !g.grip && !g.wall && !g.slides) {
      const pressed = g.hit ?? (floor.parts.length > 1 ? g.part : null);
      setSelected(g.held ? pressed : pressed === selected ? null : pressed);
    }
    drop();
  };

  /** Drags something new out of the palette onto the floor. */
  const pullNew = (event: PointerEvent, item: NewItem) => {
    const its = newSize(item);
    const kind = "kind" in item ? item.kind : null;
    const onPaper = (at: Point) =>
      at.x > size.x && at.x < size.x + size.w && at.y > size.y && at.y < size.y + size.h;
    over.current = "";
    carry(event, {
      onMove: (at) => {
        if (!onPaper(at)) {
          over.current = "";
          setLifted(null);
          return;
        }
        const p = onFloor(at);
        showLanding("new", kind, { x: p.x - its.w / 2, y: p.y - its.h / 2, ...its });
      },
      onEnd: (at) => {
        setLifted(null);
        if (at && onPaper(at)) add(item, onFloor(at));
      },
    });
  };

  /* ------------------------------------------------------------ keys */

  const focusItem = (id: string) => itemElement(id)?.focus();
  const pressKey = (event: KeyboardEvent) => {
    if ((event.target as Element).closest("input, [role=dialog], [role=listbox]")) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      void undo();
      return;
    }
    if (event.key === "Escape") return setSelected(null);
    if (mode === "plan" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.key === "+" || event.key === "=") return zoom(1.35);
      if (event.key === "-") return zoom(1 / 1.35);
      if (event.key === "0") return setView(null);
      const way = ARROWS[event.key];
      if (way && event.target === frame.current) {
        event.preventDefault();
        setView(inSight({ ...view, x: view.x - way.x * 80, y: view.y - way.y * 80 }));
        return;
      }
    }
    const id = (event.target as Element).closest("[data-item]")?.getAttribute("data-item");
    const box = items.find((i) => i.id === id);
    if (!id || !box || event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      if (selected === id) {
        const kind = floor.things.find((t) => t.id === id)?.kind ?? null;
        // Steps over whatever is in the way, to the next free spot.
        for (let n = 1; n <= Math.max(all.w, all.h); n++) {
          const wanted = { ...box, x: box.x + arrow.x * n, y: box.y + arrow.y * n };
          const land = landing(kind, wanted, id);
          if (
            !land ||
            (kind !== "entrance" && (land.x !== wanted.x || land.y !== wanted.y)) ||
            (land.x === box.x && land.y === box.y)
          )
            continue;
          if (kind)
            editThing(
              id,
              thingBox(land),
              `Moved: ${thingName(thing!).toLowerCase()}.`,
              `move:${id}`,
            );
          else editTable(id, { x: land.x, y: land.y }, `Moved ${table!.label}.`, `move:${id}`);
          return;
        }
        return;
      }
      // Goes to the nearest thing that way, straight ahead before off to the side.
      let next: string | null = null;
      let nearest = Infinity;
      for (const other of items) {
        const [dx, dy] = [
          other.x + other.w / 2 - box.x - box.w / 2,
          other.y + other.h / 2 - box.y - box.h / 2,
        ];
        const ahead = dx * arrow.x + dy * arrow.y;
        const aside = Math.abs(dx * arrow.y) + Math.abs(dy * arrow.x);
        if (other.id !== id && ahead > 0 && ahead + aside * 2 < nearest) {
          nearest = ahead + aside * 2;
          next = other.id;
        }
      }
      if (next) focusItem(next);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      const beside = items.find((i) => i.id !== id);
      remove(id);
      if (beside) focusItem(beside.id);
    }
  };

  /* ------------------------------------------------------------ the page */

  const act = useRef({ add, pullNew });
  useLayoutEffect(() => {
    act.current = { add, pullNew };
  });
  const steady = useMemo(
    () => ({
      add: (item: NewItem) => act.current.add(item),
      pull: (event: PointerEvent, item: NewItem) => act.current.pullNew(event, item),
    }),
    [],
  );
  const palette = (
    <Palette
      wedding={wedding}
      upstairs={floors[0]!.id !== floor.id}
      seats={like.seats}
      fullTables={hall.tables.length >= MAX_TABLES}
      fullFloor={floor.things.length >= MAX_THINGS}
      onAdd={steady.add}
      onPull={steady.pull}
    />
  );
  const neighbour = neighbourOf(hall, building, floor);
  const floorPanel = (
    <div className="grid gap-5">
      <BuildingStack
        hall={hall}
        building={building}
        here={floor.id}
        onOpen={openFloor}
        onAdd={addFloor}
        onNewBuilding={addBuilding}
      />
      {neighbour && !sameWalls(neighbour.floor, floor) ? (
        <div className="grid gap-3">
          <p className="text-label text-text-muted">
            The dotted line on the plan is {neighbour.floor.name}, {neighbour.where} this floor.
          </p>
          <Button variant="secondary" onClick={() => copyWalls(neighbour.floor)}>
            Same walls as {neighbour.floor.name}
          </Button>
        </div>
      ) : null}
      <FloorPanel
        key={floor.id}
        floor={floor}
        tables={tables.length}
        missing={missing.length}
        waiting={waiting.length}
        people={people}
        onEdit={editFloor}
        onSize={
          floor.parts.length === 1 ? (patch) => resizePart(floor.parts[0]!.id, patch) : undefined
        }
        onSetOut={setOut}
        onLineUp={lineTables}
        onRemove={floors.length > 1 ? removeFloor : undefined}
      />
    </div>
  );
  const actions = (id: string, turn?: () => void) => (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2">
      {turn ? (
        <Button
          variant="secondary"
          className="px-3"
          icon={<RotateCw className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={turn}
        >
          Turn
        </Button>
      ) : null}
      <Button
        variant="secondary"
        className="px-3"
        disabled={table ? hall.tables.length >= MAX_TABLES : floor.things.length >= MAX_THINGS}
        icon={<Copy className="size-5" strokeWidth={1.75} aria-hidden />}
        onClick={copy}
      >
        Copy
      </Button>
      <Button
        variant="secondary"
        className="px-3"
        icon={<Trash2 className="size-5" strokeWidth={1.75} aria-hidden />}
        onClick={() => remove(id)}
      >
        Remove
      </Button>
    </div>
  );
  const chosen = table ? (
    <TablePanel
      key={table.id}
      table={table}
      tables={hall.tables}
      floors={hall.floors}
      titleOf={(f) => floorTitle(hall, f)}
      guests={seated.find((s) => s.table.id === table.id)!.guests}
      free={table.seats - (taken.get(table.id) ?? 0)}
      onEdit={(patch, said, tag) => editTable(table.id, patch, said, tag)}
      onFloor={(id) => {
        const to = hall.floors.find((f) => f.id === id)!;
        editTable(
          table.id,
          { floor: id, x: undefined, y: undefined },
          `${table.label} is on ${to.name} now.`,
        );
        openFloor(id);
        setSelected(table.id);
      }}
      onAlike={
        hall.tables.every((t) => t.seats === table.seats && t.shape === table.shape)
          ? undefined
          : () => {
              const next = now();
              save(
                {
                  ...next,
                  tables: next.tables.map((t) => ({
                    ...t,
                    seats: table.seats,
                    shape: table.shape,
                  })),
                },
                `Every table is ${SHAPE_LABELS[table.shape].toLowerCase()} with ${seatCount(table.seats)}.`,
              );
            }
      }
    >
      {actions(
        table.id,
        table.shape === "long"
          ? () => editTable(table.id, { turned: !table.turned }, `Turned ${table.label}.`)
          : undefined,
      )}
    </TablePanel>
  ) : thing ? (
    <ThingPanel
      key={thing.id}
      thing={thing}
      floor={floor}
      onEdit={(patch, said, tag) => editThing(thing.id, patch, said, tag)}
    >
      {actions(
        thing.id,
        thing.kind !== "entrance" && thing.w !== thing.h
          ? () =>
              editThing(
                thing.id,
                { w: thing.h, h: thing.w },
                `Turned: ${thingName(thing).toLowerCase()}.`,
              )
          : undefined,
      )}
    </ThingPanel>
  ) : part ? (
    <div className="grid gap-4">
      <h2 className="flex min-h-11 items-center font-ceremony text-title">Part of the room</h2>
      <div className="grid gap-3">
        <Feet
          label="Width"
          value={part.w}
          min={MIN_PART}
          max={MAX_ROOM_WIDTH}
          onChange={(w) => resizePart(part.id, { w })}
        />
        <Feet
          label="Length"
          value={part.h}
          min={MIN_PART}
          max={MAX_ROOM_DEPTH}
          onChange={(h) => resizePart(part.id, { h })}
        />
      </div>
      {isWhole(floor.parts.filter((p) => p !== part)) ? (
        <Button
          variant="secondary"
          icon={<Trash2 className="size-5" strokeWidth={1.75} aria-hidden />}
          onClick={() => {
            reshape(
              floor.parts.filter((p) => p !== part),
              "Took out a part of the room.",
            );
            setSelected(null);
          }}
        >
          Remove this part
        </Button>
      ) : (
        <p className="text-label text-text-muted">
          It joins the other parts, so it can't be removed.
        </p>
      )}
    </div>
  ) : null;
  const close = (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Close"
      className="shrink-0"
      onClick={() => setSelected(null)}
    >
      <X className="size-5" strokeWidth={1.75} aria-hidden />
    </Button>
  );

  const shown = draft ?? floor;
  const gripAt =
    thing && thing.kind !== "entrance" && !lifted
      ? shown.things.find((t) => t.id === thing.id)!
      : null;
  const drawn = boundsOf(shown);
  // Walls are pulled when nothing else is chosen, or only those of the chosen part.
  const pullable =
    work === "things" || lifted ? [] : shown.parts.filter((p) => !part || p.id === part.id);
  const tabStop = items.some((i) => i.id === active) ? active! : items[0]?.id;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-(--z-nav) flex flex-col text-text"
      onKeyDown={pressKey}
    >
      <p id="hall-keys" className="sr-only">
        Arrow keys go from one thing to the next. Press Enter to choose one, then the arrow keys
        move it and Delete removes it. Plus and minus zoom, 0 shows the whole floor.
      </p>
      <div
        ref={frame}
        tabIndex={0}
        role="group"
        aria-label={floor.name}
        aria-describedby="hall-keys"
        className="graph-paper pointer-events-auto -outline-offset-2 absolute inset-0 cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing [-webkit-touch-callout:none]"
        style={
          { "--k": `${view.k}px`, "--x": `${view.x}px`, "--y": `${view.y}px` } as CSSProperties
        }
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
        onFocus={(event) => setActive((event.target as Element).getAttribute("data-item"))}
        onContextMenu={(event) => event.preventDefault()}
        onMouseDown={(event) => event.button === 1 && event.preventDefault()}
        onDoubleClick={(event) => {
          if (
            (event.target as Element).closest(
              "[data-item], [data-wall], [data-grip], [role=button]",
            )
          )
            return;
          if (zoomedIn) setView(null);
          else zoom(2.2, { x: event.clientX, y: event.clientY });
        }}
      >
        <div
          ref={sheetOf}
          className="absolute left-0 top-0 origin-top-left will-change-transform"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(1)` }}
        >
          {size.w > 0 ? (
            <svg
              className="absolute block max-w-none overflow-visible"
              viewBox={`${drawn.x - PAD} ${drawn.y - PAD} ${drawn.w + 2 * PAD} ${drawn.h + 2 * PAD}`}
              width={(drawn.w + 2 * PAD) * view.k}
              height={(drawn.h + 2 * PAD) * view.k}
              style={{ left: (drawn.x - PAD) * view.k, top: (drawn.y - PAD) * view.k }}
            >
              <FloorDrawing
                floor={shown}
                tables={tables}
                taken={taken}
                count={view.k >= COUNT_FROM}
                measured
                onPress={(id) => {
                  setWork("things");
                  setSelected(id === selected ? null : id);
                }}
                editing={{ selected, lifted, tabStop }}
              />
              {neighbour && !sameWalls(neighbour.floor, shown) ? (
                <FloorOutline floor={neighbour.floor} on={shown} k={view.k} />
              ) : null}
              {part ? (
                <PartOutline part={shown.parts.find((p) => p.id === part.id)!} k={view.k} />
              ) : null}
              {pullable.map((p) => (
                <WallHandles
                  key={p.id}
                  parts={shown.parts}
                  part={p}
                  k={view.k}
                  onExtend={
                    floor.parts.length < MAX_PARTS && !draft ? (side) => extend(p, side) : undefined
                  }
                />
              ))}
              {gripAt ? (
                <g data-grip className="cursor-nwse-resize">
                  <circle
                    cx={gripAt.x + gripAt.w}
                    cy={gripAt.y + gripAt.h}
                    r={22 / view.k}
                    fill="transparent"
                  />
                  <rect
                    x={gripAt.x + gripAt.w - 6 / view.k}
                    y={gripAt.y + gripAt.h - 6 / view.k}
                    width={12 / view.k}
                    height={12 / view.k}
                    strokeWidth={2 / view.k}
                    fill="var(--color-paper)"
                    stroke="var(--areca)"
                  />
                </g>
              ) : null}
            </svg>
          ) : null}
        </div>
      </div>
      <header className="pointer-events-auto relative flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-surface px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:px-4">
        <Link
          to="/invitations/$id/arrangements"
          params={{ id: eventId }}
          search={{ view: "map" }}
          aria-label="Back to arrangements"
          className={
            "grid size-11 shrink-0 place-items-center rounded-full outline-current hover:bg-sunken"
          }
        >
          <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />
        </Link>
        <h1 className="font-ceremony text-title max-sm:sr-only">Hall map</h1>
        <SegmentedControl
          aria-label="View"
          value={mode}
          onValueChange={(next) => {
            setMode(next as "plan" | "venue");
            setSelected(null);
          }}
          options={[
            { value: "plan", label: "Plan" },
            { value: "venue", label: wide ? "Venue in 3D" : "In 3D" },
          ]}
          className="w-auto"
        />
        {mode === "plan" ? (
          <>
            {buildingsOf(hall).length > 1 ? (
              <Select
                aria-label="Building"
                value={building.id}
                onValueChange={(id) => openFloor(floorsIn(hall, id)[0]!.id)}
                options={buildingsOf(hall).map((b) => ({ value: b.id, label: b.name }))}
              />
            ) : null}
            <nav
              aria-label="Floors"
              className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-full border border-border bg-surface p-1 [scrollbar-width:none] max-md:order-last max-md:w-full md:ml-3"
            >
              {floors.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-current={f.id === floor.id ? "true" : undefined}
                  onClick={() => openFloor(f.id)}
                  className={cn(
                    "min-h-11 shrink-0 rounded-full px-4 text-label font-semibold transition-colors",
                    f.id === floor.id
                      ? "bg-young text-betel"
                      : "text-text-muted hover:bg-sunken hover:text-text",
                  )}
                >
                  {f.name}
                </button>
              ))}
              {floors.length < MAX_FLOORS ? (
                <button
                  type="button"
                  onClick={addFloor}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-label font-semibold text-text-muted hover:bg-sunken hover:text-text"
                >
                  <Plus className="size-4" strokeWidth={2} aria-hidden />
                  Add floor
                </button>
              ) : null}
            </nav>
          </>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          <p role="status" className="line-clamp-1 max-w-80 text-label max-lg:sr-only">
            {said ?? "Changes save by themselves."}
          </p>
          <Button
            variant="secondary"
            aria-label="Undo"
            className="px-3"
            disabled={!said}
            icon={<Undo2 className="size-5" strokeWidth={1.75} aria-hidden />}
            onClick={() => void undo()}
          >
            <span className="max-md:hidden">Undo</span>
          </Button>
          <Link
            to="/invitations/$id/arrangements"
            params={{ id: eventId }}
            search={{ view: "map" }}
            className={buttonStyles({ variant: "primary", className: "px-5" })}
          >
            Done
          </Link>
        </div>
      </header>

      {mode === "venue" ? (
        <Suspense
          fallback={
            <div
              role="status"
              aria-label="Loading the venue"
              className="min-h-0 flex-1 bg-sunken"
            />
          }
        >
          <VenueEditor
            hall={hall}
            now={now}
            onSave={save}
            onUndo={() => void undo()}
            floorId={floor.id}
            onFloor={setFloorId}
            onPlan={(id) => {
              openFloor(id);
              setMode("plan");
            }}
          />
        </Suspense>
      ) : null}
      <div
        className={cn(
          "relative flex min-h-0 flex-1 max-md:flex-col md:gap-3 md:p-4",
          mode === "venue" && "hidden",
        )}
      >
        <aside
          aria-label="Add to the hall"
          className="w-72 shrink-0 self-start overflow-y-auto pointer-events-auto rounded-xl border border-border bg-surface p-4 shadow-rest max-h-full [scrollbar-width:thin] max-md:hidden"
        >
          {palette}
        </aside>

        <div ref={free} className="relative min-h-0 min-w-0 flex-1">
          <div className="absolute inset-x-2 top-2 grid justify-items-center gap-1.5 text-center md:top-0">
            <SegmentedControl
              aria-label="What to move"
              value={work}
              onValueChange={(next) => {
                setWork(next as "things" | "walls");
                setSelected(null);
              }}
              options={[
                { value: "things", label: "Tables" },
                { value: "walls", label: "Walls" },
              ]}
              className="pointer-events-auto w-auto"
            />
            {work === "walls" && !part ? (
              <p className="rounded-full bg-surface px-3 py-1 text-label text-text-muted">
                Pull a wall, or press + for more room.
              </p>
            ) : null}
          </div>
          {zoomedIn ? (
            <Overview
              floor={shown}
              items={items}
              seen={seenIn(view, size)}
              widest={Math.min(120, size.w * 0.24)}
              glass={glass}
              onLook={lookAt}
              onEnd={() => setView(live.current)}
            />
          ) : null}
          <div
            role="group"
            aria-label="Zoom"
            className="pointer-events-auto absolute bottom-3 right-3 flex rounded-full border border-border bg-surface p-1 shadow-rest"
          >
            <Button
              variant="ghost"
              size="icon"
              aria-label="Zoom out"
              onClick={() => zoom(1 / 1.35)}
            >
              <Minus className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Show the whole floor"
              onClick={() => setView(null)}
            >
              <Maximize className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => zoom(1.35)}>
              <Plus className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
          </div>
        </div>

        {wide ? (
          <aside
            aria-label={chosen ? "What you chose" : "This floor"}
            className="max-h-full w-80 shrink-0 self-start overflow-y-auto pointer-events-auto rounded-xl border border-border bg-surface p-4 shadow-rest [scrollbar-width:thin]"
          >
            {chosen ? (
              <div className="relative [&_h2]:pr-11">
                <div className="absolute right-0 top-0">{close}</div>
                {chosen}
              </div>
            ) : (
              floorPanel
            )}
          </aside>
        ) : chosen ? (
          <div
            role="group"
            aria-label="What you chose"
            className="pointer-events-auto flex min-h-19 shrink-0 items-center gap-2 border-t border-border bg-surface px-3 pb-[env(safe-area-inset-bottom)]"
          >
            <p className="min-w-0 flex-1 px-1">
              <span className="block truncate font-semibold">
                {table ? table.label : thing ? thingName(thing) : "Part of the room"}
              </span>
              <span className="block truncate text-label text-text-muted">
                {table
                  ? `${taken.get(table.id) ?? 0} of ${seatCount(table.seats)}`
                  : `${feet((thing ?? part)!.w)} by ${feet((thing ?? part)!.h)} feet`}
              </span>
            </p>
            {table || thing ? (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Copy"
                  disabled={
                    table ? hall.tables.length >= MAX_TABLES : floor.things.length >= MAX_THINGS
                  }
                  onClick={copy}
                >
                  <Copy className="size-5" strokeWidth={1.75} aria-hidden />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Remove"
                  onClick={() => remove((table ?? thing)!.id)}
                >
                  <Trash2 className="size-5" strokeWidth={1.75} aria-hidden />
                </Button>
              </>
            ) : null}
            <Button className="px-4" onClick={() => setSheet("chosen")}>
              Change
            </Button>
          </div>
        ) : (
          <div className="pointer-events-auto grid shrink-0 grid-cols-2 gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Button
              size="lg"
              icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />}
              onClick={() => setSheet("add")}
            >
              Add
            </Button>
            <Button
              size="lg"
              variant="secondary"
              icon={<SlidersHorizontal className="size-5" strokeWidth={1.75} aria-hidden />}
              onClick={() => setSheet("floor")}
            >
              This floor
            </Button>
          </div>
        )}
      </div>

      <Dialog
        open={!wide && sheet !== null && (sheet !== "chosen" || chosen !== null)}
        onOpenChange={(open) => !open && setSheet(null)}
      >
        {sheet ? (
          <DialogContent
            title={
              sheet === "add" ? "Add to the hall" : sheet === "floor" ? "This floor" : "Change it"
            }
          >
            <div className="pb-4">
              {sheet === "add" ? palette : sheet === "floor" ? floorPanel : chosen}
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}

/** What of the floor is on screen, in steps. */
const seenIn = (view: View, size: Box): Box => ({
  x: (size.x - view.x) / view.k,
  y: (size.y - view.y) / view.k,
  w: size.w / view.k,
  h: size.h / view.k,
});

/** The whole floor, small, while one is close up. Press or drag on it to go there. The keys do the same on the plan. */
function Overview({
  floor,
  items,
  seen,
  widest,
  glass,
  onLook,
  onEnd,
}: {
  floor: Floor;
  items: readonly (Box & { id: string })[];
  seen: Box;
  /** In pixels, either way. */
  widest: number;
  glass: RefObject<SVGRectElement | null>;
  onLook: (point: Point) => void;
  onEnd: () => void;
}) {
  const all = boundsOf(floor);
  const k = Math.min(widest / all.w, widest / all.h);
  const look = (event: PointerEvent<SVGSVGElement>) => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    onLook({ x: all.x + (event.clientX - left) / k, y: all.y + (event.clientY - top) / k });
  };
  return (
    <div
      aria-hidden
      className="pointer-events-auto absolute bottom-3 left-3 rounded-lg border border-border bg-surface p-2 shadow-rest"
    >
      <svg
        viewBox={`${all.x} ${all.y} ${all.w} ${all.h}`}
        width={all.w * k}
        height={all.h * k}
        className="block cursor-pointer touch-none overflow-hidden"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          look(event);
        }}
        onPointerMove={(event) =>
          event.currentTarget.hasPointerCapture(event.pointerId) && look(event)
        }
        onPointerUp={onEnd}
        onPointerCancel={onEnd}
      >
        {floor.parts.map((p) => (
          <rect key={p.id} x={p.x} y={p.y} width={p.w} height={p.h} fill="var(--color-sunken)" />
        ))}
        {items.map((i) => (
          <rect
            key={i.id}
            x={i.x}
            y={i.y}
            width={i.w}
            height={i.h}
            rx={0.4}
            fill="currentColor"
            fillOpacity={0.35}
          />
        ))}
        <rect
          ref={glass}
          x={seen.x}
          y={seen.y}
          width={seen.w}
          height={seen.h}
          fill="var(--areca)"
          fillOpacity={0.12}
          stroke="var(--areca)"
          strokeWidth={2 / k}
        />
      </svg>
    </div>
  );
}

/** The chosen part of the room. */
function PartOutline({ part, k }: { part: Part; k: number }) {
  return (
    <rect
      x={part.x}
      y={part.y}
      width={part.w}
      height={part.h}
      fill="var(--areca)"
      fillOpacity={0.05}
      stroke="var(--areca)"
      strokeWidth={2 / k}
      strokeDasharray={`${8 / k} ${5 / k}`}
      pointerEvents="none"
    />
  );
}

/** On every outside wall of a part: a bar to pull it by, and a plus that builds on there. Always the size of a finger. */
function WallHandles({
  parts,
  part,
  k,
  onExtend,
}: {
  parts: readonly Part[];
  part: Part;
  k: number;
  onExtend?: (side: Side) => void;
}) {
  return SIDES.map((side) => {
    const open = openWall(parts, part, side);
    if (!open) return null;
    const flat = side === "top" || side === "bottom";
    const both = onExtend !== undefined && open.length * k > 110;
    const bar = onSide(part, side, open.from + open.length * (both ? 0.27 : 0.5), 0.15);
    const plus = onSide(part, side, open.from + open.length * 0.73, 0.15);
    const [w, h] = flat ? [40 / k, 10 / k] : [10 / k, 40 / k];
    return (
      <g key={side}>
        <g
          data-wall={`${part.id} ${side}`}
          className={flat ? "cursor-ns-resize" : "cursor-ew-resize"}
        >
          <title>Pull this wall</title>
          <rect
            x={bar.x - (flat ? 30 : 22) / k}
            y={bar.y - (flat ? 22 : 30) / k}
            width={(flat ? 60 : 44) / k}
            height={(flat ? 44 : 60) / k}
            fill="transparent"
          />
          <rect
            x={bar.x - w / 2}
            y={bar.y - h / 2}
            width={w}
            height={h}
            rx={5 / k}
            fill="var(--color-paper)"
            stroke="var(--areca)"
            strokeWidth={2 / k}
          />
        </g>
        {both ? (
          <g
            role="button"
            tabIndex={0}
            aria-label={`Extend the room ${SIDE_WORDS[side]}`}
            className="cursor-pointer outline-none [&:focus-visible>circle:last-of-type]:stroke-focus-ring"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onExtend(side)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              event.stopPropagation();
              onExtend(side);
            }}
          >
            <title>Extend the room here</title>
            <circle cx={plus.x} cy={plus.y} r={22 / k} fill="transparent" />
            <circle
              cx={plus.x}
              cy={plus.y}
              r={13 / k}
              fill="var(--areca)"
              stroke="var(--color-paper)"
              strokeWidth={2 / k}
            />
            <path
              d={`M${plus.x - 6 / k} ${plus.y}h${12 / k}M${plus.x} ${plus.y - 6 / k}v${12 / k}`}
              stroke="var(--color-paper)"
              strokeWidth={2.2 / k}
              strokeLinecap="round"
            />
          </g>
        ) : null}
      </g>
    );
  });
}

/** A picture with its name under it. The picture is the thing itself, so it has no box around it until you point at it. */
const PICK =
  "grid min-w-0 content-end justify-items-center gap-1.5 rounded-lg px-1 py-2 text-center text-label font-medium leading-tight transition-[background-color,scale] duration-(--duration-fast) hover:bg-young/60 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45";

const PARTY: readonly ThingKind[] = [
  "stage",
  "poruwa",
  "dance",
  "buffet",
  "bar",
  "cake",
  "music",
  "gifts",
  "photo",
];

/** Everything that can go on a floor. Press one to add it, or drag it to its place. */
const Palette = memo(function Palette({
  wedding,
  upstairs,
  seats,
  fullTables,
  fullFloor,
  onAdd,
  onPull,
}: {
  wedding: boolean;
  /** Not the lowest floor, so nothing leads outside. */ upstairs: boolean;
  seats: number;
  fullTables: boolean;
  fullFloor: boolean;
  onAdd: (item: NewItem) => void;
  onPull: (event: PointerEvent, item: NewItem) => void;
}) {
  const things = (kinds: readonly ThingKind[]) => (
    <div className="grid grid-cols-3 gap-1">
      {kinds.map((kind) => (
        <button
          key={kind}
          type="button"
          disabled={fullFloor}
          className={PICK}
          onClick={() => onAdd({ kind })}
          onPointerDown={(event) => onPull(event, { kind })}
        >
          <ThingPicture kind={kind} className="h-11 max-w-full" />
          {THING_LABELS[kind]}
        </button>
      ))}
    </div>
  );
  return (
    <div className="grid gap-4">
      <section className="grid gap-1">
        <h2 className="font-ceremony text-lead">Tables for {seats}</h2>
        <div className="grid grid-cols-3 gap-1">
          {TABLE_SHAPES.map((shape) => (
            <button
              key={shape}
              type="button"
              disabled={fullTables}
              className={PICK}
              onClick={() => onAdd({ shape })}
              onPointerDown={(event) => onPull(event, { shape })}
            >
              <TablePicture table={{ shape, seats: 8 }} className="size-16" />
              {SHAPE_LABELS[shape]}
            </button>
          ))}
        </div>
        {fullTables ? (
          <p className="text-label text-text-muted">A hall holds {MAX_TABLES} tables at most.</p>
        ) : null}
      </section>
      <section className="grid gap-1">
        <h2 className="font-ceremony text-lead">For the party</h2>
        {things(PARTY.filter((kind) => wedding || kind !== "poruwa"))}
      </section>
      <section className="grid gap-1">
        <h2 className="font-ceremony text-lead">The building</h2>
        {things(
          THINGS.filter((kind) => !PARTY.includes(kind) && !(upstairs && kind === "entrance")),
        )}
      </section>
    </div>
  );
});

/** A name typed where it stands. Saved when you leave it; `onSave` gets null when it is left empty. */
function NameField({
  label,
  value,
  placeholder,
  max,
  onSave,
}: {
  label: string;
  value: string;
  placeholder?: string;
  max: number;
  onSave: (name: string | null) => void;
}) {
  const [name, setName] = useState(value);
  return (
    <label className="grid gap-1.5 text-label font-semibold">
      {label}
      <Input
        className="font-normal"
        value={name}
        placeholder={placeholder}
        maxLength={max}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => {
          const next = name.trim();
          if (next !== value) onSave(next || null);
          if (!next && !placeholder) setName(value);
        }}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      />
    </label>
  );
}

/** A size in feet. */
function Feet({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (steps: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-label font-semibold">
        {label} <span className="block font-normal text-text-muted">feet</span>
      </span>
      <NumberField
        label={`${label} in feet`}
        value={feet(value)}
        step={STEP_FEET}
        min={feet(min)}
        max={feet(max)}
        onValueChange={(next) => onChange(Math.round(next / STEP_FEET))}
      />
    </div>
  );
}

function FloorPanel({
  floor,
  tables,
  missing,
  waiting,
  people,
  onEdit,
  onSize,
  onSetOut,
  onLineUp,
  onRemove,
}: {
  floor: Floor;
  tables: number;
  missing: number;
  waiting: number;
  people: number;
  onEdit: (patch: Partial<Floor>, said: string, tag?: string) => void;
  /** Left out once the room has more parts, which each have a size. */ onSize?: (patch: {
    w?: number;
    h?: number;
  }) => void;
  onSetOut: () => void;
  onLineUp: () => void;
  /** Left out for the only floor. */ onRemove?: () => void;
}) {
  return (
    <div className="grid gap-5">
      {missing > 0 ? (
        <div className="grid gap-2 rounded-lg bg-young p-3 text-betel">
          <p className="text-label font-medium">
            {tables === 0
              ? `You have ${peopleCount(people)} to seat.`
              : `${waiting === 1 ? "1 family" : `${waiting} families`} still ${waiting === 1 ? "needs" : "need"} a table.`}
          </p>
          <Button onClick={onSetOut}>
            Add {missing} {missing === 1 ? "table" : "tables"}
          </Button>
        </div>
      ) : null}
      <NameField
        label="Name of this floor"
        value={floor.name}
        max={FLOOR_NAME_MAX}
        onSave={(name) => name && onEdit({ name }, `This floor is ${name} now.`)}
      />
      <section className="grid gap-3">
        {onSize ? (
          <>
            <Feet
              label="Width"
              value={floor.parts[0]!.w}
              min={MIN_PART}
              max={MAX_ROOM_WIDTH}
              onChange={(w) => onSize({ w })}
            />
            <Feet
              label="Length"
              value={floor.parts[0]!.h}
              min={MIN_PART}
              max={MAX_ROOM_DEPTH}
              onChange={(h) => onSize({ h })}
            />
          </>
        ) : null}
        <p className="text-label text-text-muted">
          {onSize
            ? "Or choose Walls over the plan, to pull them and to extend the room."
            : "Pull a wall by its bar, or press + to extend the room. Press a part of the room to move or remove it."}
        </p>
      </section>
      <section className="grid gap-2">
        <h2 className="text-label font-semibold">Floor</h2>
        <div className="grid grid-cols-4 gap-2">
          {SURFACES.map((surface) => (
            <button
              key={surface}
              type="button"
              aria-pressed={surface === floor.surface}
              onClick={() =>
                onEdit(
                  { surface },
                  `The floor is ${SURFACE_LABELS[surface].toLowerCase()}.`,
                  "surface",
                )
              }
              className={cn(
                PICK,
                "justify-items-stretch p-1 pb-2",
                surface === floor.surface && "bg-young text-betel hover:bg-young",
              )}
            >
              <SurfaceSwatch surface={surface} />
              {SURFACE_LABELS[surface]}
            </button>
          ))}
        </div>
      </section>
      <div className="grid gap-2">
        {tables > 1 ? (
          <Button
            variant="secondary"
            icon={<Rows3 className="size-5" strokeWidth={1.75} aria-hidden />}
            onClick={onLineUp}
          >
            Line up the tables
          </Button>
        ) : null}
        {onRemove ? (
          <Button
            variant="secondary"
            icon={<Trash2 className="size-5" strokeWidth={1.75} aria-hidden />}
            onClick={onRemove}
          >
            Remove this floor
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function TablePanel({
  table,
  tables,
  floors,
  titleOf,
  guests,
  free,
  onEdit,
  onFloor,
  onAlike,
  children,
}: {
  table: PlacedTable;
  tables: readonly Table[];
  floors: readonly Floor[];
  titleOf: (floor: Floor) => string;
  guests: readonly PartyView[];
  free: number;
  onEdit: (patch: Partial<Table>, said: string, tag?: string) => void;
  onFloor: (id: string) => void;
  /** Left out when every table already is. */ onAlike?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <h2 className="flex min-h-11 items-center font-ceremony text-title">{table.label}</h2>
      <div className="flex items-center justify-between gap-3">
        <span className="text-label font-semibold">Seats</span>
        <NumberField
          label={`Seats at ${table.label}`}
          value={table.seats}
          min={MIN_TABLE_SEATS}
          max={MAX_TABLE_SEATS}
          onValueChange={(seats) =>
            onEdit({ seats }, `${table.label} has ${seatCount(seats)}.`, `seats:${table.id}`)
          }
        />
      </div>
      <SegmentedControl
        aria-label="Shape"
        value={table.shape}
        onValueChange={(shape) =>
          onEdit({ shape: shape as Table["shape"] }, `${table.label} is ${shape} now.`)
        }
        options={TABLE_SHAPES.map((shape) => ({ value: shape, label: SHAPE_LABELS[shape] }))}
      />
      {children}
      <TableName
        key={table.label}
        table={table}
        tables={tables}
        onRename={(label) => onEdit({ label }, `${table.label} is now ${label}.`)}
      />
      {floors.length > 1 ? (
        <div className="grid gap-1.5 text-label font-semibold">
          Floor
          <Select
            aria-label="Floor"
            value={table.floor}
            onValueChange={(id) => id !== table.floor && onFloor(id)}
            options={floors.map((f) => ({ value: f.id, label: titleOf(f) }))}
          />
        </div>
      ) : null}
      {onAlike ? (
        <Button
          variant="link"
          className="min-h-11 justify-self-start underline underline-offset-4"
          onClick={onAlike}
        >
          Make every table like this
        </Button>
      ) : null}
      <section className="grid gap-1 border-t border-border pt-3">
        <h3 className={cn("text-label font-semibold", free < 0 && "text-danger")}>
          {guests.length === 0
            ? "Nobody sits here yet"
            : `Who sits here, ${freeWords(free).toLowerCase()}`}
        </h3>
        <ul className="grid gap-1 text-label">
          {guests.map((party) => (
            <li key={party.id} className="break-words">
              {party.displayName}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ThingPanel({
  thing,
  floor,
  onEdit,
  children,
}: {
  thing: Thing;
  floor: Floor;
  onEdit: (patch: Partial<Thing>, said: string, tag?: string) => void;
  children: ReactNode;
}) {
  const name = thingName(thing);
  const resize = (patch: Partial<Thing>) => {
    const { w, h } = { ...thing, ...patch };
    onEdit(
      patch,
      thing.kind === "entrance"
        ? `${name} is ${feet(Math.max(w, h))} feet wide.`
        : `${name} is ${feet(w)} by ${feet(h)} feet.`,
      `size:${thing.id}`,
    );
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <h2 className="flex min-h-11 items-center font-ceremony text-title">{name}</h2>
      <NameField
        label="Name"
        value={thing.label ?? ""}
        placeholder={thing.kind === "entrance" ? "e.g. Family entrance" : THING_LABELS[thing.kind]}
        max={THING_LABEL_MAX}
        onSave={(label) =>
          onEdit({ label: label ?? undefined }, label ? `Named it ${label}.` : "Took the name off.")
        }
      />
      {thing.kind === "entrance" ? (
        <Feet
          label="Width"
          value={Math.max(thing.w, thing.h)}
          min={2}
          max={6}
          onChange={(long) => resize(thing.w > thing.h ? { w: long } : { h: long })}
        />
      ) : (
        <div className="grid gap-3">
          <Feet
            label="Width"
            value={thing.w}
            min={1}
            max={boundsOf(floor).w}
            onChange={(w) => resize({ w })}
          />
          <Feet
            label="Length"
            value={thing.h}
            min={1}
            max={boundsOf(floor).h}
            onChange={(h) => resize({ h })}
          />
        </div>
      )}
      {children}
    </div>
  );
}
