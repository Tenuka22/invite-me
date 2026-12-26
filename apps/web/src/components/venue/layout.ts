/**
 * The shape of a campus, without any drawing. Plans are whole squares: `x` runs right and `y` runs down on paper. A building's floors all use
 * its own plan squares, and its site says where the plan's corner lies on the ground and how many quarter turns it has.
 */

export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Rect extends Point {
  readonly w: number;
  readonly d: number;
}
/** One room or hall. Several rectangles that touch are one space with no walls between them, each under its own roof. */
export interface Space {
  readonly id: string;
  readonly name: string;
  readonly note?: string | undefined;
  readonly rects: ReadonlyArray<Rect>;
  /** What the floor is made of. Plain when left out. */
  readonly surface?: "wood" | "cloth" | "leaf" | undefined;
  /** Only to look at: it is not chosen or moved. */
  readonly fixed?: boolean | undefined;
  /** Drawn as in use. */
  readonly busy?: boolean | undefined;
}
/** A thing that stands on a floor, by its middle. Sizes are in squares. */
export interface Item extends Point {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly turn: Turn;
  readonly w?: number | undefined;
  readonly d?: number | undefined;
  /** How many sit at it, for a table with chairs. */
  readonly seats?: number | undefined;
  /** Part of the picture (desks drawn from a room's seats), not something to select. */
  readonly fixed?: boolean | undefined;
}
/** A doorway in a wall, from its first corner. */
export interface Door extends Point {
  readonly along: "x" | "y";
  readonly length: number;
}
export interface Level {
  readonly id: string;
  readonly label: string;
  readonly level: number;
  readonly spaces: ReadonlyArray<Space>;
  readonly items: ReadonlyArray<Item>;
  /** The doorways to the outside. Left out, every room gets one of its own. */
  readonly doors?: ReadonlyArray<Door> | undefined;
  /** A garden: no walls and no roof. */
  readonly open?: boolean | undefined;
}
export type Turn = 0 | 1 | 2 | 3;
export interface Site extends Point {
  readonly turn: Turn;
}
export interface Block {
  readonly id: string;
  readonly name: string;
  readonly site: Site;
  readonly levels: ReadonlyArray<Level>;
}
export interface Path {
  readonly id: string;
  readonly width: number;
  readonly points: ReadonlyArray<Point>;
}
export interface Campus {
  readonly blocks: ReadonlyArray<Block>;
  readonly paths: ReadonlyArray<Path>;
}

/** What an empty building looks like until it has a room. */
export const EMPTY_PLOT: Rect = { x: 0, y: 0, w: 6, d: 4 };

export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;

export const boundsOf = (rects: ReadonlyArray<Rect>): Rect => {
  if (rects.length === 0) return EMPTY_PLOT;
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    w: Math.max(...rects.map((r) => r.x + r.w)) - x,
    d: Math.max(...rects.map((r) => r.y + r.d)) - y,
  };
};

export const rectsOf = (block: Pick<Block, "levels">): ReadonlyArray<Rect> => {
  const rects = block.levels.flatMap((l) => l.spaces.flatMap((s) => s.rects));
  return rects.length === 0 ? [EMPTY_PLOT] : rects;
};

/** A point of the plan, on the ground. Quarter turns keep whole squares whole. */
export const toGround = (site: Site, p: Point): Point => {
  const [x, y] = (
    [
      [p.x, p.y],
      [-p.y, p.x],
      [-p.x, -p.y],
      [p.y, -p.x],
    ] as const
  )[site.turn];
  return { x: site.x + x, y: site.y + y };
};

/** A step on the ground, as a step on the building's plan. */
export const toPlanStep = (turn: Turn, step: Point): Point => {
  const [x, y] = (
    [
      [step.x, step.y],
      [step.y, -step.x],
      [-step.x, -step.y],
      [-step.y, step.x],
    ] as const
  )[turn];
  return { x: x + 0, y: y + 0 };
};

export const groundRect = (site: Site, r: Rect): Rect => {
  const a = toGround(site, r);
  const b = toGround(site, { x: r.x + r.w, y: r.y + r.d });
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    d: Math.abs(a.y - b.y),
  };
};

/** A quarter turn to the right about the building's own middle, so it stays where it stands. */
export const turned = (block: Pick<Block, "site" | "levels">): Site => {
  const all = boundsOf(rectsOf(block));
  const middle = { x: all.x + all.w / 2, y: all.y + all.d / 2 };
  const turn = ((block.site.turn + 1) % 4) as Turn;
  const now = toGround(block.site, middle);
  const next = toGround({ x: 0, y: 0, turn }, middle);
  return { x: Math.round(now.x - next.x), y: Math.round(now.y - next.y), turn };
};

/** Buildings that stand in each other. */
export const clashes = (blocks: ReadonlyArray<Block>): ReadonlySet<string> => {
  const placed = blocks.map((b) => ({
    id: b.id,
    rects: rectsOf(b).map((r) => groundRect(b.site, r)),
  }));
  const hit = new Set<string>();
  placed.forEach((a, i) =>
    placed.slice(i + 1).forEach((b) => {
      if (a.rects.some((r) => b.rects.some((q) => overlaps(r, q)))) hit.add(a.id).add(b.id);
    }),
  );
  return hit;
};

/** Whether the rectangles form one piece: each reaches the first through shared edges, not corners. */
export const isWhole = (rects: ReadonlyArray<Rect>): boolean => {
  const touch = (a: Rect, b: Rect) => {
    const across = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const down = Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y);
    return across >= 0 && down >= 0 && across + down > 0;
  };
  const reached = new Set([0]);
  for (const i of reached) rects.forEach((r, j) => touch(rects[i]!, r) && reached.add(j));
  return rects.length > 0 && reached.size === rects.length;
};

/** The first square where a plan of this size fits, near the top left. */
export const freeSpot = (
  size: { readonly w: number; readonly d: number },
  taken: ReadonlyArray<Rect>,
  across = 22,
): Point => {
  for (let y = 0; ; y++) {
    for (let x = 0; x + size.w <= Math.max(across, size.w); x++)
      if (!taken.some((t) => overlaps({ x, y, ...size }, t))) return { x, y };
  }
};

/** A straight piece of wall between two spaces, or between a space and the outside (null). */
export interface Wall extends Point {
  readonly along: "x" | "y";
  readonly length: number;
  /** The space above or left of the wall, and the one below or right of it. */
  readonly before: string | null;
  readonly after: string | null;
}

export const wallsOf = (spaces: ReadonlyArray<Space>): ReadonlyArray<Wall> => {
  const cells = new Map<string, string>();
  for (const space of spaces) {
    for (const r of space.rects) {
      for (let y = r.y; y < r.y + r.d; y++)
        for (let x = r.x; x < r.x + r.w; x++) cells.set(`${x},${y}`, space.id);
    }
  }
  const all = boundsOf(spaces.flatMap((s) => s.rects));
  const at = (x: number, y: number) => cells.get(`${x},${y}`) ?? null;
  const walls: Array<Wall> = [];
  const trace = (along: "x" | "y", lines: number, steps: number) => {
    for (let line = 0; line <= lines; line++) {
      let open = null as Wall | null;
      for (let step = 0; step <= steps; step++) {
        const [x, y] = along === "x" ? [all.x + step, all.y + line] : [all.x + line, all.y + step];
        const before = step === steps ? null : along === "x" ? at(x, y - 1) : at(x - 1, y);
        const after = step === steps ? null : at(x, y);
        if (open && open.before === before && open.after === after) {
          open = { ...open, length: open.length + 1 };
          continue;
        }
        if (open) walls.push(open);
        open = before === after ? null : { x, y, along, length: 1, before, after };
      }
      if (open) walls.push(open);
    }
  };
  if (spaces.length > 0) {
    trace("x", all.d, all.w);
    trace("y", all.w, all.d);
  }
  return walls;
};

/** Where each space is entered from outside: the middle of its longest wall at the front, or of its longest outer wall when it has no front. */
export const doorsOf = (walls: ReadonlyArray<Wall>): ReadonlyMap<string, Wall> => {
  const doors = new Map<string, Wall>();
  const worth = (w: Wall) => w.length + (w.along === "x" && w.after === null ? 1000 : 0);
  for (const wall of walls) {
    if (wall.before !== null && wall.after !== null) continue;
    const id = (wall.before ?? wall.after)!;
    const best = doors.get(id);
    if (!best || worth(wall) > worth(best)) doors.set(id, wall);
  }
  return doors;
};

/** The doorsteps of a building on the ground: where a path can begin or end. */
export const doorstepsOf = (block: Block): ReadonlyArray<Point> => {
  const ground = block.levels.find((l) => l.level === 0) ?? block.levels[0];
  if (!ground || ground.open) return [];
  const walls = wallsOf(ground.spaces);
  const doors: ReadonlyArray<Wall> = ground.doors
    ? ground.doors.flatMap((d) => {
        const wall = walls.find((w) => (w.before === null || w.after === null) && holds(w, d));
        return wall ? [{ ...wall, ...d }] : [];
      })
    : [...doorsOf(walls).values()];
  return doors.map((w) => {
    const out = w.before === null ? -1 : 1;
    return toGround(
      block.site,
      w.along === "x"
        ? { x: w.x + w.length / 2, y: w.y + out }
        : { x: w.x + out, y: w.y + w.length / 2 },
    );
  });
};

/** Whether a doorway lies in this piece of wall. */
export const holds = (wall: Wall, door: Door): boolean => {
  if (wall.along !== door.along) return false;
  const [line, at, from, step] =
    wall.along === "x" ? [wall.y, door.y, wall.x, door.x] : [wall.x, door.x, wall.y, door.y];
  return line === at && step >= from && step + door.length <= from + wall.length;
};

/** What the sky sees: rectangles with nothing above them get a roof, the rest a flat ceiling. */
export const roofed = (levels: ReadonlyArray<Level>, level: Level): ReadonlyArray<Rect> => {
  if (level.open) return [];
  const above = levels
    .filter((l) => l.level > level.level && !l.open)
    .flatMap((l) => l.spaces.flatMap((s) => s.rects));
  return level.spaces.flatMap((s) => s.rects).filter((r) => !above.some((a) => overlaps(r, a)));
};

export const lengthOf = (points: ReadonlyArray<Point>): number =>
  points
    .slice(1)
    .reduce((sum, p, i) => sum + Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y), 0);
