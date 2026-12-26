import { z } from "zod";

import { MAX_TABLES, type Seatable, type Table, autoSeat, labelKey, seatsTaken, tableSchema, tablesProblem } from "./seating";

/**
 * Where things stand in the hall. Pure, so the browser lays it out and the server only checks and keeps it.
 * A floor is a grid of steps. One step is five feet, so a round table for ten and its chairs take two each way.
 */

export const STEP_FEET = 5;
export const MIN_PART = 2;
export const MAX_PARTS = 8;
export const MAX_ROOM_WIDTH = 40;
export const MAX_ROOM_DEPTH = 60;
/** In one building. */
export const MAX_FLOORS = 6;
export const MAX_BUILDINGS = 8;
export const MAX_PATHS = 30;
export const BUILDING_NAME_MAX = 40;
export const MAX_THINGS = 40;
export const FLOOR_NAME_MAX = 40;
export const THING_LABEL_MAX = 40;

/** Everything on a floor that isn't a table. There can be any number of each. */
export const THINGS = ["entrance", "stage", "poruwa", "dance", "music", "buffet", "bar", "cake", "gifts", "photo", "stairs", "lift", "toilets", "kitchen", "pillar"] as const;
export type ThingKind = (typeof THINGS)[number];

/** Steps from the floor's left wall and from its top wall, to a thing's top left corner. */
const across = z.number().int().min(0).max(MAX_ROOM_WIDTH - 1);
const down = z.number().int().min(0).max(MAX_ROOM_DEPTH - 1);

export const thingSchema = z.object({
  id: z.string().min(1).max(60),
  kind: z.enum(THINGS),
  /** What the host calls it, such as "Family entrance". Without one it goes by its kind. */
  label: z.string().trim().min(1).max(THING_LABEL_MAX).optional(),
  x: across,
  y: down,
  w: z.number().int().min(1).max(MAX_ROOM_WIDTH),
  h: z.number().int().min(1).max(MAX_ROOM_DEPTH),
});
export type Thing = z.infer<typeof thingSchema>;

export const SURFACES = ["wood", "carpet", "tiles", "grass"] as const;
export type Surface = (typeof SURFACES)[number];

const partSchema = z.object({ id: z.string().min(1).max(60), x: across, y: down, w: z.number().int().min(MIN_PART).max(MAX_ROOM_WIDTH), h: z.number().int().min(MIN_PART).max(MAX_ROOM_DEPTH) });
/** A rectangle of floor. A room starts as one, and is extended by adding more against it. */
export type Part = z.infer<typeof partSchema>;

export const floorSchema = z.object({
  id: z.string().min(1).max(60),
  name: z.string().trim().min(1).max(FLOOR_NAME_MAX),
  parts: z.array(partSchema).min(1).max(MAX_PARTS),
  surface: z.enum(SURFACES),
  things: z.array(thingSchema).max(MAX_THINGS),
  /** The building it is in. Halls saved before there were several have none, and stand in the first. */
  building: z.string().min(1).max(60).optional(),
  /** Where this floor's corner is in its building, so floors stay on top of each other when one of them is extended. Left out at the corner itself. */
  at: z.object({ x: z.number().int().min(-1000).max(1000), y: z.number().int().min(-1000).max(1000) }).optional(),
});
export type Floor = z.infer<typeof floorSchema>;

const onGround = z.number().min(-1000).max(1000).multipleOf(0.5);

/** A building of the venue. Its corner lies here on the ground, turned this many quarters to the right. */
const buildingSchema = z.object({ id: z.string().min(1).max(60), name: z.string().trim().min(1).max(BUILDING_NAME_MAX), x: z.number().int().min(-1000).max(1000), y: z.number().int().min(-1000).max(1000), turn: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]) });
export type Building = z.infer<typeof buildingSchema>;

/** A path on the ground: how wide, and its bends. */
const pathSchema = z.object({ id: z.string().min(1).max(60), width: z.number().int().min(1).max(6), points: z.array(z.object({ x: onGround, y: onGround })).min(2).max(60) });
export type Path = z.infer<typeof pathSchema>;

export const hallSchema = z.object({
  floors: z.array(floorSchema).min(1).max(MAX_FLOORS * MAX_BUILDINGS),
  tables: z.array(tableSchema).max(MAX_TABLES),
  /** Left out while the venue is one building. */
  buildings: z.array(buildingSchema).min(1).max(MAX_BUILDINGS).optional(),
  paths: z.array(pathSchema).max(MAX_PATHS).optional(),
});
export type Hall = z.infer<typeof hallSchema>;

/** A table that has a spot: which floor it is on, and where. */
export type PlacedTable = Table & { floor: string; x: number; y: number };
export type PlacedHall = Omit<Hall, "tables"> & { tables: PlacedTable[] };

const ONLY_BUILDING: Building = { id: "main", name: "Main building", x: 0, y: 0, turn: 0 };
/** The buildings of the venue. There is always one. */
export const buildingsOf = ({ buildings }: Pick<Hall, "buildings">): readonly [Building, ...Building[]] => (buildings ?? [ONLY_BUILDING]) as [Building, ...Building[]];
export const buildingOf = (hall: Pick<Hall, "buildings">, floor: Pick<Floor, "building">): Building => {
  const all = buildingsOf(hall);
  return all.find((b) => b.id === floor.building) ?? all[0];
};
export const floorsIn = (hall: Pick<Hall, "buildings" | "floors">, buildingId: string): Floor[] => hall.floors.filter((floor) => buildingOf(hall, floor).id === buildingId);
/** What a floor is called where all of them are listed: with its building, when there are several. */
export const floorTitle = (hall: Pick<Hall, "buildings">, floor: Pick<Floor, "building" | "name">): string => (buildingsOf(hall).length > 1 ? `${buildingOf(hall, floor).name}, ${floor.name}` : floor.name);

export type Spot = { x: number; y: number };
export type Box = Spot & { w: number; h: number };

export const THING_SIZE: Record<ThingKind, { w: number; h: number }> = {
  entrance: { w: 2, h: 1 },
  stage: { w: 6, h: 2 },
  poruwa: { w: 2, h: 2 },
  dance: { w: 4, h: 4 },
  music: { w: 2, h: 2 },
  buffet: { w: 5, h: 1 },
  bar: { w: 3, h: 1 },
  cake: { w: 2, h: 1 },
  gifts: { w: 2, h: 1 },
  photo: { w: 2, h: 2 },
  stairs: { w: 2, h: 3 },
  lift: { w: 2, h: 2 },
  toilets: { w: 3, h: 2 },
  kitchen: { w: 3, h: 2 },
  pillar: { w: 1, h: 1 },
};

/** What a hall is before the host changes it. */
const FIRST_FLOOR: Floor = {
  id: "main",
  name: "Main hall",
  parts: [{ id: "room", x: 0, y: 0, w: 12, h: 12 }],
  surface: "wood",
  things: [
    { id: "stage", kind: "stage", x: 3, y: 0, w: 6, h: 2 },
    { id: "entrance", kind: "entrance", x: 5, y: 11, w: 2, h: 1 },
  ],
};

/** The hall as stored in `event.tables`: null before the first save, and only a list of tables in plans saved before floors. */
export function parseHall(json: string | null): Hall {
  const stored: unknown = json === null ? [] : JSON.parse(json);
  return Array.isArray(stored) ? { floors: [FIRST_FLOOR], tables: z.array(tableSchema).parse(stored) } : hallSchema.parse(stored);
}

/** Why a hall can't be saved, or null when it can. */
export function hallProblem(hall: Hall): string | null {
  const { floors, tables } = hall;
  const buildings = buildingsOf(hall);
  const ids = new Set(floors.map((floor) => floor.id));
  if (ids.size !== floors.length) return "Each floor needs its own id.";
  if (tables.some((table) => table.floor !== undefined && !ids.has(table.floor))) return "A table is on a floor that isn't there.";
  if (new Set(buildings.map((b) => b.id)).size !== buildings.length) return "Each building needs its own id.";
  if (hall.buildings && floors.some((floor) => floor.building !== undefined && !buildings.some((b) => b.id === floor.building))) return "A floor is in a building that isn't there.";
  if (buildings.some((b) => floorsIn(hall, b.id).length === 0)) return "Every building needs a floor.";
  if (buildings.some((b) => floorsIn(hall, b.id).length > MAX_FLOORS)) return `A building has at most ${MAX_FLOORS} floors.`;
  if (hall.paths && new Set(hall.paths.map((p) => p.id)).size !== hall.paths.length) return "Each path needs its own id.";
  if (floors.some((floor) => !isWhole(floor.parts))) return "Every part of a room has to touch the rest of it.";
  const things = floors.flatMap((floor) => floor.things.map((thing) => thing.id));
  if (new Set(things).size !== things.length) return "Each thing in the hall needs its own id.";
  return tablesProblem(tables);
}

/* ---------------------------------------------------------------- sizes */

/** A chair takes two feet of a table's edge, and there are three feet of chairs around it. */
const CHAIR_FEET = 2;
const RIM_FEET = 2.3;

/** The steps a table and its chairs take, so a table for thirty is drawn as big as it is. */
export function tableSize({ shape, seats, turned }: Pick<Table, "shape" | "seats" | "turned">): { w: number; h: number } {
  const steps = (feet: number) => Math.max(2, Math.ceil(feet / STEP_FEET));
  if (shape === "long") {
    const long = steps((Math.ceil(seats / 2) * CHAIR_FEET));
    return turned ? { w: 2, h: long } : { w: long, h: 2 };
  }
  const side = steps(shape === "round" ? (seats * CHAIR_FEET) / Math.PI + RIM_FEET : Math.ceil(seats / 4) * CHAIR_FEET + RIM_FEET);
  return { w: side, h: side };
}

export const tableBox = (table: Pick<PlacedTable, "shape" | "seats" | "turned" | "x" | "y">): Box => ({ x: table.x, y: table.y, ...tableSize(table) });
export const thingBox = ({ x, y, w, h }: Box): Box => ({ x, y, w, h });
export const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

type Room = { parts: readonly Part[] };

/** The rectangle around a room. */
export function boundsOf({ parts }: Room): Box {
  const x = Math.min(...parts.map((p) => p.x));
  const y = Math.min(...parts.map((p) => p.y));
  return { x, y, w: Math.max(...parts.map((p) => p.x + p.w)) - x, h: Math.max(...parts.map((p) => p.y + p.h)) - y };
}

/** Which steps of the rectangle around a room are floor. Asked for again and again while something is dragged, so kept. */
type Cells = Box & { floor: Uint8Array };
const known = new WeakMap<readonly Part[], Cells>();
function cellsOf(room: Room): Cells {
  const found = known.get(room.parts);
  if (found) return found;
  const box = boundsOf(room);
  const floor = new Uint8Array(box.w * box.h);
  for (const part of room.parts) for (let y = part.y; y < part.y + part.h; y++) floor.fill(1, (y - box.y) * box.w + part.x - box.x, (y - box.y) * box.w + part.x - box.x + part.w);
  const cells = { ...box, floor };
  known.set(room.parts, cells);
  return cells;
}
const isFloor = ({ x: left, y: top, w, h, floor }: Cells, x: number, y: number) => x >= left && y >= top && x < left + w && y < top + h && floor[(y - top) * w + x - left] === 1;

/** Whether the parts make one room: you can walk from any of them to any other. */
export function isWhole(parts: readonly Part[]): boolean {
  const joined = new Set([parts[0]!]);
  const beside = (a: Box, b: Box) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0 && a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
  for (const part of joined) for (const other of parts) if (beside(part, other)) joined.add(other);
  return joined.size === parts.length;
}

/**
 * The room's walls: closed runs of corners, clockwise around the floor, so the room is on the right hand all along.
 * A courtyard in the middle gives a second run.
 */
export function wallsOf(room: Room): Spot[][] {
  const cells = cellsOf(room);
  const key = (p: Spot) => `${p.x},${p.y}`;
  const from = new Map<string, { at: Spot; to: Spot }[]>();
  const wall = (at: Spot, to: Spot) => from.set(key(at), [...(from.get(key(at)) ?? []), { at, to }]);
  for (let y = cells.y; y < cells.y + cells.h; y++) {
    for (let x = cells.x; x < cells.x + cells.w; x++) {
      if (!isFloor(cells, x, y)) continue;
      if (!isFloor(cells, x, y - 1)) wall({ x, y }, { x: x + 1, y });
      if (!isFloor(cells, x + 1, y)) wall({ x: x + 1, y }, { x: x + 1, y: y + 1 });
      if (!isFloor(cells, x, y + 1)) wall({ x: x + 1, y: y + 1 }, { x, y: y + 1 });
      if (!isFloor(cells, x - 1, y)) wall({ x, y: y + 1 }, { x, y });
    }
  }
  const runs: Spot[][] = [];
  for (const edges of from.values()) {
    while (edges.length > 0) {
      const run: Spot[] = [];
      let edge = edges.pop();
      let way = { x: 0, y: 0 };
      while (edge) {
        const next = { x: edge.to.x - edge.at.x, y: edge.to.y - edge.at.y };
        if (next.x !== way.x || next.y !== way.y) run.push(edge.at);
        way = next;
        // Where two corners of the room meet, turning right stays with the same one.
        const on: { at: Spot; to: Spot }[] = from.get(key(edge.to)) ?? [];
        const right = on.findIndex(({ at, to }) => to.x - at.x === -way.y && to.y - at.y === way.x);
        edge = on.splice(Math.max(right, 0), 1)[0];
      }
      // Started halfway along a wall: that is no corner.
      const [first, second, last] = [run[0]!, run[1]!, run.at(-1)!];
      if ((first.x === second.x && first.x === last.x) || (first.y === second.y && first.y === last.y)) run.shift();
      runs.push(run);
    }
  }
  return runs;
}

/** The free spot in the room nearest to `wanted`, which is `wanted` itself when nothing stands there. Null when the floor is full. */
export function freeSpot(room: Room, { x: wx, y: wy, w, h }: Box, taken: readonly Box[]): Spot | null {
  const cells = cellsOf(room);
  // How many steps up and left of each one can't be stood on, so any box is checked with four sums.
  const wide = cells.w + 1;
  const blocked = Uint8Array.from(cells.floor, (floor) => 1 - floor);
  for (const box of taken) {
    for (let y = Math.max(box.y, cells.y); y < Math.min(box.y + box.h, cells.y + cells.h); y++) {
      for (let x = Math.max(box.x, cells.x); x < Math.min(box.x + box.w, cells.x + cells.w); x++) blocked[(y - cells.y) * cells.w + x - cells.x] = 1;
    }
  }
  const sums = new Uint16Array(wide * (cells.h + 1));
  for (let y = 0; y < cells.h; y++) for (let x = 0; x < cells.w; x++) sums[(y + 1) * wide + x + 1] = sums[y * wide + x + 1]! + sums[(y + 1) * wide + x]! - sums[y * wide + x]! + blocked[y * cells.w + x]!;
  let best: Spot | null = null;
  let nearest = Infinity;
  for (let y = 0; y <= cells.h - h; y++) {
    for (let x = 0; x <= cells.w - w; x++) {
      const away = (x + cells.x - wx) ** 2 + (y + cells.y - wy) ** 2;
      if (away < nearest && sums[(y + h) * wide + x + w]! - sums[y * wide + x + w]! - sums[(y + h) * wide + x]! + sums[y * wide + x]! === 0) {
        nearest = away;
        best = { x: x + cells.x, y: y + cells.y };
      }
    }
  }
  return best;
}

const isFree = (box: Box, taken: readonly Box[]) => !taken.some((other) => overlaps(box, other));

/** The room with its far wall moved out. */
function deeper(floor: Floor, by: number): Floor {
  const { y, h } = boundsOf(floor);
  return settleThings({ ...floor, parts: floor.parts.map((part) => (part.y + part.h === y + h ? { ...part, h: part.h + by } : part)) });
}

/* ---------------------------------------------------------------- doors */

export type Side = "top" | "right" | "bottom" | "left";
type DoorSpot = Box & { side: Side };

/** Every place along the walls a door this long can go, and which way it opens. */
function doorSpots(room: Room, length: number): DoorSpot[] {
  return wallsOf(room).flatMap((corners) => corners.flatMap((from, i) => {
    const to = corners[(i + 1) % corners.length]!;
    const run = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
    // Going clockwise the room is on the right hand, so the way a wall runs says which side it is.
    const side: Side = to.x > from.x ? "top" : to.x < from.x ? "bottom" : to.y > from.y ? "right" : "left";
    const [left, top] = [Math.min(from.x, to.x), Math.min(from.y, to.y)];
    return Array.from({ length: Math.max(0, run - length + 1) }, (_, n): DoorSpot => {
      if (side === "top") return { side, x: left + n, y: top, w: length, h: 1 };
      if (side === "bottom") return { side, x: left + n, y: top - 1, w: length, h: 1 };
      if (side === "left") return { side, x: left, y: top + n, w: 1, h: length };
      return { side, x: left - 1, y: top + n, w: 1, h: length };
    });
  }));
}

/** Doors stand in a wall: the free place along the walls whose middle is nearest to `middle`. */
export function doorSpot(room: Room, middle: Spot, length: number, taken: readonly Box[]): DoorSpot | null {
  let best: DoorSpot | null = null;
  let nearest = Infinity;
  for (const spot of doorSpots(room, length)) {
    const away = (spot.x + spot.w / 2 - middle.x) ** 2 + (spot.y + spot.h / 2 - middle.y) ** 2;
    if (away < nearest && isFree(spot, taken)) {
      nearest = away;
      best = spot;
    }
  }
  return best;
}

/** The wall a door is in. */
export const doorSide = (room: Room, door: Box): Side => doorSpots(room, Math.max(door.w, door.h)).find((spot) => spot.x === door.x && spot.y === door.y && spot.w === door.w && spot.h === door.h)?.side ?? "bottom";

/* ---------------------------------------------------------------- places */

const byLabel = new Intl.Collator("en", { numeric: true });
/** How far tables stand apart, the airiest first: space between rows is given up last, for the people carrying plates. */
const roomy = [
  { across: 1, down: 1, edge: 1 },
  { across: 1, down: 1, edge: 0 },
  { across: 0, down: 1, edge: 1 },
  { across: 0, down: 1, edge: 0 },
  { across: 0, down: 0, edge: 0 },
];

/** Lines tables up in centred rows from the stage back, in the order of their names, around whatever else is there. Null when they don't fit. */
function rows(tables: readonly Table[], room: Room, taken: readonly Box[], from: number): Map<string, Spot> | null {
  const sorted = tables.map((table) => ({ id: table.id, label: table.label, ...tableSize(table) })).sort((a, b) => byLabel.compare(a.label, b.label));
  const all = boundsOf(room);
  const cells = cellsOf(room);
  const inside = ({ x, y, w, h }: Box) => {
    for (let i = 0; i < w * h; i++) if (!isFloor(cells, x + (i % w), y + Math.floor(i / w))) return false;
    return true;
  };
  for (const { across, down, edge } of roomy) {
    const step = 2 + across;
    const columns = Math.floor((all.w - 2 * edge + across) / step);
    const left = all.x + Math.floor((all.w - columns * step + across) / 2);
    const boxes = [...taken];
    const spots = new Map<string, Spot>();
    let next = 0;
    for (let y = all.y + from + down; y < all.y + all.h - edge && next < sorted.length; y += 2 + down) {
      for (let column = 0; column < columns && next < sorted.length; column++) {
        const { id, w, h } = sorted[next]!;
        const box = { x: left + column * step, y, w, h };
        if (!inside(box) || !isFree(box, boxes)) continue;
        boxes.push(box);
        spots.set(id, { x: box.x, y });
        next++;
      }
    }
    if (next === sorted.length) return spots;
  }
  return null;
}

/** Lines up the tables of one floor. The room gets deeper when they don't fit. */
export function lineUp(floor: Floor, tables: readonly Table[]): { floor: Floor; tables: PlacedTable[] } {
  const stage = floor.things.find((thing) => thing.kind === "stage" && thing.y === boundsOf(floor).y);
  for (let room = floor; ; room = deeper(room, 1)) {
    const spots = rows(tables, room, room.things.map(thingBox), stage ? stage.h : 0);
    if (spots) return { floor: room, tables: tables.map((table) => ({ ...table, floor: floor.id, ...spots.get(table.id)! })) };
    if (boundsOf(room).h >= MAX_ROOM_DEPTH) return pack(room, tables);
  }
}

/** More tables than rows can hold: each goes wherever there is still room. */
function pack(floor: Floor, tables: readonly Table[]): { floor: Floor; tables: PlacedTable[] } {
  const taken = floor.things.map(thingBox);
  return { floor, tables: tables.map((table) => put(floor, table, { x: 0, y: 0 }, taken)) };
}

/** Puts a table at the free spot nearest to where it is wanted. */
function put(floor: Floor, table: Table, wanted: Spot, taken: Box[]): PlacedTable {
  const size = tableSize(table);
  const spot = freeSpot(floor, { ...wanted, ...size }, taken) ?? wanted;
  taken.push({ ...spot, ...size });
  return { ...table, floor: floor.id, ...spot };
}

/** After the room changed: doors go back into a wall, and whatever is left outside or in something else's way steps aside. */
function settleThings(floor: Floor): Floor {
  const all = boundsOf(floor);
  const taken: Box[] = [];
  // Doors first: they can only be in a wall, so the rest makes way for them.
  const spots = new Map<string, Box>();
  for (const thing of [...floor.things].sort((a, b) => Number(b.kind === "entrance") - Number(a.kind === "entrance"))) {
    const size = { w: Math.min(thing.w, all.w), h: Math.min(thing.h, all.h) };
    // With no room left it stays about where it was, still inside the walls.
    let box: Box = { ...size, x: Math.min(thing.x, all.x + all.w - size.w), y: Math.min(thing.y, all.y + all.h - size.h) };
    if (thing.kind === "entrance") {
      const door = doorSpot(floor, { x: thing.x + thing.w / 2, y: thing.y + thing.h / 2 }, Math.max(size.w, size.h), taken);
      if (door) box = thingBox(door);
    } else {
      box = { ...box, ...freeSpot(floor, { ...size, x: thing.x, y: thing.y }, taken) };
    }
    taken.push(box);
    spots.set(thing.id, box);
  }
  const settled = floor.things.map((thing) => {
    const box = spots.get(thing.id)!;
    return box.x === thing.x && box.y === thing.y && box.w === thing.w && box.h === thing.h ? thing : { ...thing, ...box };
  });
  return settled.every((thing, i) => thing === floor.things[i]) ? floor : { ...floor, things: settled };
}

/** A room for this many tables: about as wide as it is deep, with the stage in the middle of the top wall and the door across from it. */
function roomFor(floor: Floor, count: number): Floor {
  // Once it has been extended it is somebody's own room.
  if (floor.parts.length > 1) return floor;
  const [part] = floor.parts as [Part];
  const close = count > 24;
  const columns = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(count * 1.2))));
  const step = close ? 2 : 3;
  const w = Math.max(part.w, columns * step + (close ? 2 : 1));
  const h = Math.max(part.h, 2 + Math.ceil(count / columns) * step + 3);
  const middle = (thing: Thing): Thing => ({ ...thing, x: Math.max(0, Math.min(w - thing.w, thing.x + Math.floor((w - part.w) / 2))), y: thing.kind === "entrance" && thing.y === part.h - 1 ? h - 1 : thing.y });
  return settleThings({ ...floor, parts: [{ ...part, w, h }], things: floor.things.map(middle) });
}

/** Where a floor's corner is in its building. */
export const cornerOf = ({ at }: Pick<Floor, "at">): Spot => at ?? { x: 0, y: 0 };

/** A room extended to the left or upwards starts at nought again, with everything in it moved along. Its corner in the building moves the other way, so nothing really moves. */
function fromCorner(hall: Hall): Hall {
  const moved = new Map(hall.floors.map((floor) => [floor.id, boundsOf(floor)]).filter((entry): entry is [string, Box] => (entry[1] as Box).x !== 0 || (entry[1] as Box).y !== 0));
  if (moved.size === 0) return hall;
  const along = <T extends Spot>(thing: T, by: Spot): T => ({ ...thing, x: thing.x - by.x, y: thing.y - by.y });
  return {
    ...hall,
    floors: hall.floors.map((floor) => {
      const by = moved.get(floor.id);
      return by ? { ...floor, at: { x: cornerOf(floor).x + by.x, y: cornerOf(floor).y + by.y }, parts: floor.parts.map((part) => along(part, by)), things: floor.things.map((thing) => along(thing, by)) } : floor;
    }),
    tables: hall.tables.map((table) => {
      const by = table.floor === undefined ? undefined : moved.get(table.floor);
      return by && hasSpot(table) ? along(table, by) : table;
    }),
  };
}

const hasSpot = (table: Table): table is PlacedTable => table.floor !== undefined && table.x !== undefined && table.y !== undefined;

/* ---------------------------------------------------------------- floors on top of each other */

const goesUp = (thing: Thing) => thing.kind === "stairs" || thing.kind === "lift";
const moveBy = (box: Box, by: Spot): Box => ({ ...box, x: box.x + by.x, y: box.y + by.y });

/**
 * Joins a floor to the one under it with stairs: one above the other, near `wanted` on the upper floor, where both have room. A floor
 * that has stairs or a lift already keeps them, and the other's go in line with them.
 */
function withStairs(hall: Hall, upperId: string, id: string, wanted: Spot): Hall {
  const upper = hall.floors.find((floor) => floor.id === upperId)!;
  const floors = floorsIn(hall, buildingOf(hall, upper).id);
  const lower = floors[floors.indexOf(upper) - 1];
  if (!lower) return hall;
  /** From the lower floor's plan to the upper one's. */
  const by = { x: cornerOf(lower).x - cornerOf(upper).x, y: cornerOf(lower).y - cornerOf(upper).y };
  const back = { x: -by.x, y: -by.y };
  const on = (floor: Floor) => [...floor.things.map(thingBox), ...hall.tables.filter((table): table is PlacedTable => table.floor === floor.id && hasSpot(table)).map(tableBox)];
  const [above, below] = [upper.things.find(goesUp), lower.things.find(goesUp)];
  if (above && below) return hall;
  const size = above ?? below ?? THING_SIZE.stairs;
  const near = { w: size.w, h: size.h, ...(above ? { x: above.x, y: above.y } : below ? { x: below.x + by.x, y: below.y + by.y } : wanted) };
  /** What the lower floor has no floor under, as things in the way on the upper one. */
  const outside: Box[] = [];
  const under = cellsOf(lower);
  const all = boundsOf(upper);
  for (let y = all.y; y < all.y + all.h; y++) for (let x = all.x; x < all.x + all.w; x++) if (!isFloor(under, x - by.x, y - by.y)) outside.push({ x, y, w: 1, h: 1 });
  const both = above || below ? null : freeSpot(upper, near, [...on(upper), ...on(lower).map((box) => moveBy(box, by)), ...outside]);
  const up = above ?? both ?? freeSpot(upper, near, on(upper));
  const down = below ?? (up && freeSpot(lower, moveBy({ ...near, x: up.x, y: up.y }, back), on(lower)));
  const add = (floor: Floor, spot: Spot | null | undefined, thingId: string): Floor => (spot && floor.things.length < MAX_THINGS ? { ...floor, things: [...floor.things, { id: thingId, kind: "stairs", x: spot.x, y: spot.y, w: size.w, h: size.h }] } : floor);
  return {
    ...hall,
    floors: hall.floors.map((floor) => (floor === upper && !above ? add(floor, up, id) : floor === lower && !below ? add(floor, down, `${id.slice(0, 54)}-below`) : floor)),
  };
}

/** An entrance upstairs would open into the air. Only the lowest floor has them; the others are reached by stairs, which take its place. */
function fromTheGround(given: Hall): Hall {
  let hall = given;
  for (const building of buildingsOf(given)) {
    for (const { id, things } of floorsIn(given, building.id).slice(1)) {
      const door = things.find((thing) => thing.kind === "entrance");
      if (!door) continue;
      hall = { ...hall, floors: hall.floors.map((floor) => (floor.id === id ? { ...floor, things: floor.things.filter((thing) => thing.kind !== "entrance") } : floor)) };
      hall = withStairs(hall, id, door.id, door);
    }
  }
  return hall;
}

/** The hall with one more floor on top of a building: the same walls as the highest one, and stairs up to it. */
export function addFloorOn(hall: PlacedHall, buildingId: string): { hall: Hall; floor: Floor } {
  const own = floorsIn(hall, buildingId);
  const under = own.at(-1)!;
  const names = new Set(own.map((floor) => floor.name.toLowerCase()));
  let n = own.length + 1;
  while (names.has(`floor ${n}`)) n++;
  const floor: Floor = { id: crypto.randomUUID(), name: `Floor ${n}`, building: buildingId, at: under.at, parts: under.parts.map((part) => ({ ...part, id: crypto.randomUUID() })), surface: under.surface === "grass" ? "tiles" : under.surface, things: [] };
  const all = boundsOf(under);
  const corner = { x: all.x + all.w - THING_SIZE.stairs.w, y: all.y + all.h - THING_SIZE.stairs.h };
  return { hall: withStairs({ ...hall, floors: [...hall.floors, floor] }, floor.id, crypto.randomUUID(), corner), floor };
}

/** Beside everything else, with a gap to walk through. */
const besideAll = (hall: PlacedHall): Pick<Building, "x" | "y" | "turn"> => {
  const right = buildingsOf(hall).flatMap((b) =>
    floorsIn(hall, b.id).map((floor) => {
      const all = boundsOf(floor);
      const at = cornerOf(floor);
      // Its right end on the ground, whichever way the building is turned.
      return b.x + [at.x + all.w, -at.y, -at.x, at.y + all.h][b.turn]!;
    }),
  );
  return { x: Math.max(...right) + 6, y: 0, turn: 0 };
};

/** The venue with one more building beside the others: one room with an entrance. */
export function addBuildingTo(hall: PlacedHall): { hall: Hall; building: Building; floor: Floor } {
  const own = buildingsOf(hall);
  const names = new Set(own.map((building) => building.name.toLowerCase()));
  let n = own.length + 1;
  while (names.has(`building ${n}`)) n++;
  const building: Building = { id: crypto.randomUUID(), name: `Building ${n}`, ...besideAll(hall) };
  const floor: Floor = { id: crypto.randomUUID(), name: "Main floor", building: building.id, parts: [{ id: crypto.randomUUID(), x: 0, y: 0, w: 10, h: 8 }], surface: "tiles", things: [{ id: crypto.randomUUID(), kind: "entrance", x: 4, y: 7, w: 2, h: 1 }] };
  // Floors saved while there was one building say from now on which one they are in.
  return { hall: { ...hall, buildings: [...own, building], floors: [...hall.floors.map((f) => (f.building ? f : { ...f, building: own[0].id })), floor] }, building, floor };
}

/**
 * Gives every table a floor and a spot, inside the walls and clear of everything else. Those already standing well stay
 * where they are, and `last` is the one that steps aside when two are in each other's way. A floor with no room left
 * gets deeper. Before anything was placed, the room is made to fit.
 */
export function placeHall(given: Hall, last?: string): PlacedHall {
  const hall = fromTheGround(fromCorner(given));
  const [first] = hall.floors as [Floor];
  if (hall.tables.length > 0 && !hall.tables.some(hasSpot)) {
    const made = lineUp(roomFor(first, hall.tables.length), hall.tables);
    return { ...hall, floors: [made.floor, ...hall.floors.slice(1)], tables: made.tables };
  }
  const tables = new Map<string, PlacedTable>();
  const floors = hall.floors.map((floor) => {
    let room = settleThings(floor);
    const here = hall.tables.filter((table) => (table.floor ?? first.id) === floor.id);
    // Tables already standing go first, so a new one never pushes them around.
    here.sort((a, b) => Number(a.id === last) - Number(b.id === last) || Number(hasSpot(b)) - Number(hasSpot(a)));
    for (let taken = room.things.map(thingBox), i = 0; i < here.length; ) {
      const table = here[i]!;
      const size = tableSize(table);
      const wanted = hasSpot(table) ? { x: table.x, y: table.y } : { x: Math.max(0, Math.floor((boundsOf(room).w - size.w) / 2)), y: 2 };
      const spot = freeSpot(room, { ...wanted, ...size }, taken);
      if (!spot && boundsOf(room).h < MAX_ROOM_DEPTH) {
        // Start over in the deeper room: its doors have moved with the wall.
        room = deeper(room, Math.min(2, MAX_ROOM_DEPTH - boundsOf(room).h));
        taken = room.things.map(thingBox);
        i = 0;
        continue;
      }
      const at = spot ?? wanted;
      taken.push({ ...at, ...size });
      // One that stays where it is stays the same object, so the page knows not to draw it again.
      tables.set(table.id, hasSpot(table) && table.x === at.x && table.y === at.y ? table : { ...table, floor: floor.id, ...at });
      i++;
    }
    return room;
  });
  return { ...hall, floors, tables: hall.tables.map((table) => tables.get(table.id)!) };
}

/**
 * Whether a floor holds everything on it as it is given. In too small a room `placeHall` pushes the far wall out and squeezes what is too
 * wide, so this is asked before a wall moves in.
 */
export function holds(hall: Hall, floorId: string): boolean {
  const floor = hall.floors.find((f) => f.id === floorId)!;
  const held = placeHall({ floors: [floor], tables: hall.tables.filter((table) => table.floor === floorId) }).floors[0]!;
  const [asked, got] = [boundsOf(floor), boundsOf(held)];
  if (asked.w !== got.w || asked.h !== got.h) return false;
  // A door turns when it goes to another wall; nothing else changes its size.
  if (held.things.some((thing, i) => Math.max(thing.w, thing.h) !== Math.max(floor.things[i]!.w, floor.things[i]!.h) || Math.min(thing.w, thing.h) !== Math.min(floor.things[i]!.w, floor.things[i]!.h))) return false;
  return held.things.every((thing, i) => held.things.every((other, j) => j <= i || !overlaps(thing, other)));
}

/** What stands on a floor, but for one thing: what the rest has to stay clear of. */
export function boxesOn({ floors, tables }: PlacedHall, floorId: string, but?: string): Box[] {
  const floor = floors.find((f) => f.id === floorId);
  return [...(floor?.things ?? []).filter((thing) => thing.id !== but).map(thingBox), ...tables.filter((table) => table.floor === floorId && table.id !== but).map(tableBox)];
}

/* ---------------------------------------------------------------- names and numbers */

/** "Table 4" for the lowest number no table has yet. */
export function nextLabel(tables: readonly Pick<Table, "label">[]): string {
  const keys = new Set(tables.map((table) => labelKey(table.label)));
  let n = 1;
  while (keys.has(labelKey(`Table ${n}`))) n++;
  return `Table ${n}`;
}

/**
 * The tables with as many more like `like` as it takes for every family to sit together. A family too big for one
 * gets a table of its own size. With nobody to seat it returns the tables as they are.
 */
export function tablesFor(tables: readonly Table[], parties: readonly Seatable[], like: Pick<Table, "seats" | "shape">): Table[] {
  const next = [...tables];
  const size = new Map(parties.map((party) => [party.id, seatsTaken(party)]));
  const add = (seats: number) => {
    if (next.length < MAX_TABLES) next.push({ id: crypto.randomUUID(), label: nextLabel(next), seats, shape: like.shape });
  };
  while (next.length < MAX_TABLES) {
    const left = autoSeat(next, parties).leftOut.map((id) => size.get(id)!);
    if (left.length === 0) break;
    for (const seats of left) if (seats > like.seats) add(seats);
    const rest = left.reduce((sum, seats) => sum + (seats > like.seats ? 0 : seats), 0);
    for (let i = Math.ceil(rest / like.seats); i > 0; i--) add(like.seats);
  }
  return next;
}

/* ---------------------------------------------------------------- for a guest */

/** What a guest gets to see: the floor their table is on, and which table is theirs. */
export type TablePlace = { id: string; floor: Floor; /** The name of the building, when the venue has several. */ building: string | null; /** How many floors that building has. */ floors: number; tables: PlacedTable[] };

/**
 * Where a guest sits, laid out just as the host's own map shows it, or null when the hall has no such table. Tables keep their number, but a name the
 * host gave another table is nobody else's business, so it is left out here, along with ids made from names.
 */
export function placeOf(hall: Hall, seatLabel: string): TablePlace | null {
  if (!hall.tables.some((table) => labelKey(table.label) === labelKey(seatLabel))) return null;
  const placed = placeHall(hall);
  const { floors, tables } = placed;
  const mine = tables.find((table) => labelKey(table.label) === labelKey(seatLabel))!;
  const floor = floors.find((f) => f.id === mine.floor)!;
  const here = tables.filter((table) => table.floor === floor.id);
  return {
    id: `${here.findIndex((table) => table === mine)}`,
    floor,
    building: buildingsOf(placed).length > 1 ? buildingOf(placed, floor).name : null,
    floors: floorsIn(placed, buildingOf(placed, floor).id).length,
    tables: here.map((table, i) => ({ ...table, id: `${i}`, label: table === mine || /^table \d+$/i.test(table.label.trim()) ? table.label : "" })),
  };
}

/** The shortest walk to a table from an entrance, or from the stairs or the lift upstairs, round everything that stands in the way. Null when there is none. */
export function wayTo({ id, floor, tables }: TablePlace): Spot[] | null {
  const cells = cellsOf(floor);
  const mine = tables.find((table) => table.id === id)!;
  const open = Uint8Array.from(cells.floor);
  const fill = (box: Box, value: number) => {
    for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) if (isFloor(cells, x, y)) open[(y - cells.y) * cells.w + x - cells.x] = value;
  };
  // You can walk across a dance floor and through a door.
  for (const thing of floor.things) if (thing.kind !== "entrance" && thing.kind !== "dance") fill(thing, 0);
  for (const table of tables) fill(tableBox(table), 0);
  const isOpen = (x: number, y: number) => isFloor(cells, x, y) && open[(y - cells.y) * cells.w + x - cells.x] === 1;

  const key = (p: Spot) => p.y * MAX_ROOM_WIDTH * 2 + p.x;
  const from = new Map<number, Spot | null>();
  const queue: Spot[] = [];
  const doors = floor.things.filter((thing) => thing.kind === "entrance");
  const starts = doors.map((door) => ({ x: door.x + Math.floor((door.w - 1) / 2), y: door.y + Math.floor((door.h - 1) / 2) }));
  // Off the stairs on any side.
  if (doors.length === 0) for (const { x, y, w, h } of floor.things.filter(goesUp)) for (let i = -1; i <= w; i++) for (let j = -1; j <= h; j++) if ((i === -1 || i === w) !== (j === -1 || j === h)) starts.push({ x: x + i, y: y + j });
  for (const spot of starts) {
    if (!isOpen(spot.x, spot.y) || from.has(key(spot))) continue;
    from.set(key(spot), null);
    queue.push(spot);
  }
  const around = { ...tableBox(mine) };
  const beside = ({ x, y }: Spot) => (x >= around.x && x < around.x + around.w && (y === around.y - 1 || y === around.y + around.h)) || (y >= around.y && y < around.y + around.h && (x === around.x - 1 || x === around.x + around.w));
  for (const at of queue) {
    if (beside(at)) {
      const walk: Spot[] = [];
      for (let step: Spot | null | undefined = at; step; step = from.get(key(step))) walk.unshift({ x: step.x + 0.5, y: step.y + 0.5 });
      return straighten(walk, isOpen);
    }
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
      const next = { x: at.x + dx, y: at.y + dy };
      if (!isOpen(next.x, next.y) || from.has(key(next))) continue;
      from.set(key(next), at);
      queue.push(next);
    }
  }
  return null;
}

/** Cuts the corners off a walk made of single steps wherever nothing stands between two points. */
function straighten(walk: readonly Spot[], isOpen: (x: number, y: number) => boolean): Spot[] {
  const clear = (a: Spot, b: Spot) => {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4);
    for (let i = 0; i <= steps; i++) {
      const [x, y] = [a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps];
      // As wide as a person, so the line never brushes a chair.
      for (const side of [-0.3, 0.3]) if (!isOpen(Math.floor(x + side), Math.floor(y)) || !isOpen(Math.floor(x), Math.floor(y + side))) return false;
    }
    return true;
  };
  const out = [walk[0]!];
  for (let i = 0; i < walk.length - 1; ) {
    let next = i + 1;
    for (let j = walk.length - 1; j > next; j--) if (clear(walk[i]!, walk[j]!)) next = j;
    out.push(walk[next]!);
    i = next;
  }
  return out;
}
