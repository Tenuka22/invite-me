import { type Box, type Floor, type PlacedTable, STEP_FEET, type Side, type Spot, THING_SIZE, type Thing, type ThingKind, boundsOf, doorSide, tableSize, wallsOf } from "@invite-me/api/invites/hall";
import type { Table } from "@invite-me/api/invites/seating";
import { cn } from "@invite-me/ui/lib/utils";
import { type CSSProperties, type KeyboardEvent, type ReactNode, memo, useId, useLayoutEffect, useMemo, useRef } from "react";

import { HALL_SYMBOLS, type HallSymbol, type SymbolName } from "@/components/hall-symbols";
import { type Fill, fillOf, freeWords } from "@/lib/hall-seats";

/**
 * The hall as an architect draws it: a plan in pencil, seen from above. Everything is measured in steps of its grid,
 * so one drawing serves the page, the editor and paper. Line weights say what matters: walls first, then furniture,
 * then what lies on the floor. Colour is only for how full a table is.
 */

export const THING_LABELS: Record<ThingKind, string> = {
  entrance: "Entrance",
  stage: "Stage",
  poruwa: "Poruwa",
  dance: "Dance floor",
  music: "Music",
  buffet: "Buffet",
  bar: "Bar",
  cake: "Cake",
  gifts: "Gifts",
  photo: "Photos",
  stairs: "Stairs",
  lift: "Lift",
  toilets: "Toilets",
  kitchen: "Kitchen",
  pillar: "Pillar",
};
export const thingName = (thing: Pick<Thing, "kind" | "label">) => thing.label ?? THING_LABELS[thing.kind];
export const feet = (steps: number) => steps * STEP_FEET;


/** Room around the walls for the names of doors, and for the measurements when they are drawn. */
export const MARGIN = 1.2;
export const MEASURED = 2.2;

/** Pencil: soft for the floor, firm for furniture, pressed hard for walls. */
const INK = "color-mix(in oklab, var(--betel) 88%, white)";
const FINE = 0.016;
const FIRM = 0.032;
const HARD = 0.06;
/** Furniture has more lines than our own shapes, so they are thinner; thinnest where a small drawing has many. */
const FURNITURE_LINE = 0.018;
const DELICATE: Partial<Record<SymbolName, number>> = { plate: 0.006, plant: 0.009 };
const PAPER = "var(--color-paper)";

/* ---------------------------------------------------------------- tables */

type Look = Pick<Table, "seats" | "shape" | "turned">;

/** The table top and the middle of every chair. */
function anatomy(table: Look) {
  const { w, h } = tableSize(table);
  if (table.shape === "round") {
    const r = Math.min(w / 2 - 0.42, Math.max(0.42, table.seats * 0.064));
    const ring = r + 0.21;
    const chairs = Array.from({ length: table.seats }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / table.seats;
      return { x: w / 2 + ring * Math.cos(angle), y: h / 2 + ring * Math.sin(angle), turn: (angle * 180) / Math.PI + 90 };
    });
    return { w, h, top: { x: w / 2 - r, y: h / 2 - r, w: 2 * r, h: 2 * r, rx: r }, chairs, chair: Math.min(0.155, ((Math.PI * ring) / table.seats) * 0.82) };
  }
  if (table.shape === "long") {
    const long = Math.max(w, h);
    const first = Math.ceil(table.seats / 2);
    const step = (long - 0.3) / first;
    const side = (count: number, across: number) => Array.from({ length: count }, (_, i) => ({ x: 0.15 + (step * first) / count * (i + 0.5), y: across, turn: across < 1 ? 0 : 180 }));
    const flat = [...side(first, 0.37), ...side(table.seats - first, 1.63)];
    const top = { x: 0.15, y: 0.58, w: long - 0.3, h: 0.84, rx: 0.1 };
    return { w, h, top: table.turned ? { x: top.y, y: top.x, w: top.h, h: top.w, rx: top.rx } : top, chairs: table.turned ? flat.map((p) => ({ x: p.y, y: p.x, turn: p.turn === 0 ? -90 : 90 })) : flat, chair: Math.min(0.155, step * 0.42) };
  }
  const inner = w - 0.84;
  const count = (side: number) => Math.floor(table.seats / 4) + (side < table.seats % 4 ? 1 : 0);
  const along = (n: number) => Array.from({ length: n }, (_, i) => 0.42 + (inner * (i + 0.5)) / n);
  const chairs = [...along(count(0)).map((x) => ({ x, y: 0.21, turn: 0 })), ...along(count(2)).map((y) => ({ x: w - 0.21, y, turn: 90 })), ...along(count(1)).map((x) => ({ x, y: h - 0.21, turn: 180 })), ...along(count(3)).map((y) => ({ x: 0.21, y, turn: -90 }))];
  return { w, h, top: { x: 0.42, y: 0.42, w: inner, h: inner, rx: 0.12 }, chairs, chair: Math.min(0.155, (inner / Math.max(1, count(0))) * 0.42) };
}

/** Coloured pencil, so the numbers stay easy to read. */
const TOP: Record<Fill, { fill: string; ink: string }> = {
  empty: { fill: PAPER, ink: "var(--betel)" },
  room: { fill: "var(--young)", ink: "var(--betel)" },
  full: { fill: "color-mix(in oklab, var(--betel) 26%, white)", ink: "var(--betel)" },
  over: { fill: "color-mix(in oklab, var(--areca) 30%, white)", ink: "color-mix(in oklab, var(--areca) 60%, black)" },
};

const MINE = { fill: "var(--areca)", ink: "var(--on-areca, white)" };

/** A long name goes on two lines, broken near its middle. */
function linesOf(name: string): string[] {
  if (name.length <= 7 || !name.includes(" ")) return [name];
  const spaces = [...name.matchAll(/ /g)].map((m) => m.index);
  const at = spaces.reduce((best, i) => (Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2) ? i : best));
  return [name.slice(0, at), name.slice(at + 1)];
}

/** A chair from above, its back away from the table. One path, so a hall of four hundred stays light. */
function chairPath({ x, y, turn }: { x: number; y: number; turn: number }, size: number): string {
  const [cos, sin] = [Math.cos((turn * Math.PI) / 180) * (size / 0.155), Math.sin((turn * Math.PI) / 180) * (size / 0.155)];
  const at = (px: number, py: number) => `${(x + px * cos - py * sin).toFixed(3)} ${(y + px * sin + py * cos).toFixed(3)}`;
  return `M${at(-0.11, 0.13)}L${at(0.11, 0.13)}L${at(0.13, -0.06)}L${at(-0.13, -0.06)}ZM${at(-0.15, -0.09)}Q${at(0, -0.17)} ${at(0.15, -0.09)}`;
}

type TableFigureProps = { table: Look; taken?: number; name?: string; /** Also writes how many seats are taken. */ count?: boolean; paint?: readonly string[]; /** The guest's own table, filled with the strong colour. */ mine?: boolean };

/** One table and its chairs, from its top left corner. The colour says how full it is; `paint` gives each family its own chairs. */
export const TableFigure = memo(function TableFigure({ table, taken = 0, name, count, paint, mine }: TableFigureProps) {
  const { top, chairs, chair } = useMemo(() => anatomy(table), [table]);
  const fill = fillOf({ taken, free: table.seats - taken });
  const { fill: colour, ink } = mine ? MINE : paint ? TOP.empty : TOP[fill];
  const pencil = mine || (fill === "over" && !paint) ? "var(--areca)" : INK;
  const draw = (from: number, to: number) => chairs.slice(from, to).map((spot) => chairPath(spot, chair)).join("");
  const lines = linesOf(name?.replace(/^table\s+(?=\S)/i, "") ?? "");
  const longest = Math.max(1, ...lines.map((line) => line.length));
  const size = Math.max(0.17, Math.min(longest <= 3 ? 0.5 : 0.32, (top.w * 0.84) / (longest * 0.56), (top.h * 0.8) / (lines.length + (count ? 0.6 : 0))));
  const middle = { x: top.x + top.w / 2, y: top.y + top.h / 2 };
  const small = name ? Math.min(0.25, size) : size;
  const tall = (name ? lines.length * size : 0) + (count ? small * 1.15 : 0);
  return (
    <>
      <g strokeWidth={0.026} strokeLinejoin="round" strokeLinecap="round" style={{ stroke: pencil }}>
        <path d={draw(taken, chairs.length)} fill={PAPER} />
        {paint && paint.length > 0 ? chairs.slice(0, taken).map((spot, i) => <path key={i} d={chairPath(spot, chair)} style={{ fill: paint[i], stroke: paint[i] }} />) : <path d={draw(0, taken)} style={{ fill: pencil }} />}
      </g>
      <rect x={top.x} y={top.y} width={top.w} height={top.h} rx={top.rx} strokeWidth={FIRM} style={{ fill: colour, stroke: pencil }} />
      <rect x={top.x + 0.05} y={top.y + 0.05} width={top.w - 0.1} height={top.h - 0.1} rx={Math.max(0.04, top.rx - 0.05)} fill="none" strokeWidth={FINE} style={{ stroke: pencil }} opacity={0.6} />
      <g textAnchor="middle" style={{ fill: ink }} className="font-ceremony font-semibold">
        {name
          ? lines.map((line, i) => (
              <text key={i} x={middle.x} y={middle.y - tall / 2 + size * (i + 0.8)} fontSize={size}>
                {line}
              </text>
            ))
          : null}
        {count ? (
          <text x={middle.x} y={middle.y + tall / 2 - small * (name ? 0.1 : 0.22)} fontSize={small} className="tabular-nums">
            {taken}/{table.seats}
          </text>
        ) : null}
      </g>
    </>
  );
});

/** A table on its own, as big as the place it is put in. */
export function TablePicture({ className, ...figure }: TableFigureProps & { className?: string }) {
  const { w, h } = tableSize(figure.table);
  return (
    <svg aria-hidden viewBox={`0 0 ${w} ${h}`} className={cn("block", className)}>
      <TableFigure {...figure} />
    </svg>
  );
}

/* ---------------------------------------------------------------- everything else */

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const ring = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
/** A plant, as plans show them: a ring with its leaves as spokes. */
const plant = (x: number, y: number, r: number) =>
  ring(x, y, r) + Array.from({ length: 7 }, (_, i) => (2 * Math.PI * i) / 7).map((a) => `M${x} ${y}l${(r * 0.86 * Math.cos(a)).toFixed(3)} ${(r * 0.86 * Math.sin(a)).toFixed(3)}`).join("");
const spread = (from: number, to: number, apart: number) => {
  const n = Math.max(1, Math.round((to - from) / apart));
  return Array.from({ length: n }, (_, i) => from + ((to - from) * (i + 0.5)) / n);
};

/** Where the name goes, how wide it may be, and how big. */
type Words = { x: number; y: number; room: number; size: number };
/** A drawn symbol by its middle and its width; it keeps its shape. */
type Piece = { is: SymbolName; x: number; y: number; w: number; turn?: number };
/** The outline is drawn first and filled with paper; `firm` and `fine` are the lines on it. */
type Art = { body: string; firm?: string; fine?: string; dashed?: string; furniture?: readonly Piece[]; words: Words };

/** The plan symbol of each thing, lying along its longer side. */
function artOf(kind: Exclude<ThingKind, "entrance">, w: number, h: number): Art {
  const [cx, cy, i] = [w / 2, h / 2, 0.06];
  const whole = box(i, i, w - 2 * i, h - 2 * i);
  switch (kind) {
    case "stage": {
      const folds = spread(0.12, w - 0.12, 0.3);
      const fold = (w - 0.24) / folds.length;
      return {
        body: box(i, 0, w - 2 * i, h - 0.3) + box(cx - 0.8, h - 0.3, 1.6, 0.13) + box(cx - 0.8, h - 0.17, 1.6, 0.13),
        firm: `M0.12 0.16${folds.map((_, n) => `q${fold / 2} ${n % 2 ? -0.16 : 0.16} ${fold} 0`).join("")}`,
        fine: spread(0.3, h - 0.3, 0.24).map((y) => `M${i} ${y}H${cx - 0.75}M${cx + 0.75} ${y}H${w - i}`).join(""),
        furniture: [
          { is: "sofa", x: cx, y: 0.66, w: 1.05 },
          { is: "plant", x: 0.5, y: 0.68, w: 0.72 },
          { is: "plant", x: w - 0.5, y: 0.68, w: 0.72, turn: 40 },
        ],
        words: { x: cx, y: h - 0.72, room: 1.5, size: Math.min(0.5, h * 0.24) },
      };
    }
    case "poruwa": {
      return {
        body: whole,
        firm: box(0.18, 0.18, w - 0.36, h - 0.36) + [0.3, w - 0.3].flatMap((x) => [0.3, h - 0.3].map((y) => ring(x, y, 0.1))).join(""),
        fine: box(0.24, 0.24, w - 0.48, h - 0.48),
        furniture: [
          { is: "lotus", x: cx, y: h * 0.41, w: 0.78 },
          { is: "lotus", x: cx, y: h * 0.41, w: 0.48, turn: 22.5 },
        ],
        words: { x: cx, y: h * 0.76, room: w - 0.8, size: 0.32 },
      };
    }
    case "dance": {
      // Parquet laid in squares, the boards of each across those of the next.
      const cells = spread(0.2, h - 0.2, 0.5).flatMap((y, row) => spread(0.2, w - 0.2, 0.5).map((x, column) => ({ x, y, across: (row + column) % 2 === 0 })));
      return {
        body: whole,
        firm: box(0.2, 0.2, w - 0.4, h - 0.4),
        fine: cells.map(({ x, y, across }) => [-0.25, -0.125, 0, 0.125].map((d) => (across ? `M${x - 0.25} ${y + d}h0.5` : `M${x + d} ${y - 0.25}v0.5`)).join("")).join(""),
        words: { x: cx, y: cy, room: w - 0.6, size: 0.42 },
      };
    }
    case "music":
      return { body: "", furniture: [{ is: "piano", x: cx, y: (h - 0.42) / 2, w: Math.min(w - 0.3, (h - 0.5) * 0.86) }], words: { x: cx, y: h - 0.22, room: w - 0.2, size: 0.38 } };
    case "buffet":
      return {
        body: whole,
        fine: box(0.11, 0.11, w - 0.22, h - 0.22),
        furniture: spread(0.15, w - 0.15, 0.7).map((x) => ({ is: "plate", x, y: h * 0.33, w: 0.52 })),
        words: { x: cx, y: h * 0.76, room: w - 0.3, size: 0.32 },
      };
    case "bar":
      return {
        body: box(i, i, w - 2 * i, h - 0.48),
        fine: box(0.12, 0.12, w - 0.24, h - 0.6),
        furniture: spread(0.15, w - 0.15, 0.55).map((x) => ({ is: "stool", x, y: h - 0.19, w: 0.38, turn: 180 })),
        words: { x: cx, y: h * 0.32, room: w - 0.6, size: 0.34 },
      };
    case "cake":
      return { body: ring(0.5, cy, 0.42), firm: ring(0.5, cy, 0.3) + ring(0.5, cy, 0.19), fine: ring(0.5, cy, 0.37) + plant(0.5, cy, 0.09), words: { x: (w + 0.95) / 2, y: cy, room: w - 1, size: 0.36 } };
    case "gifts":
      return { body: "", furniture: [{ is: "gift", x: 0.5, y: cy, w: 0.78 }], words: { x: (w + 0.95) / 2, y: cy, room: w - 1, size: 0.36 } };
    case "photo":
      return {
        body: box(i, 0.08, w - 2 * i, 0.2) + box(cx - 0.18, h * 0.55, 0.36, 0.2),
        firm: ring(cx, h * 0.55, 0.08),
        furniture: [0.4, w - 0.4].map((x) => ({ is: "plant", x, y: 0.42, w: 0.66 })),
        dashed: `M${cx - 0.06} ${h * 0.5}L0.3 0.6M${cx + 0.06} ${h * 0.5}L${w - 0.3} 0.6`,
        words: { x: cx, y: h - 0.28, room: w - 0.2, size: 0.36 },
      };
    case "stairs": {
      const steps = Math.max(3, Math.round(h * 2.6));
      return {
        body: whole,
        firm: `M${cx} ${h - 0.3}V0.34M${cx - 0.13} 0.52L${cx} 0.34L${cx + 0.13} 0.52${ring(cx, h - 0.3, 0.04)}`,
        fine: Array.from({ length: steps - 1 }, (_, n) => `M${i} ${i + ((n + 1) * (h - 2 * i)) / steps}H${w - i}`).join(""),
        words: { x: cx, y: cy, room: w - 0.4, size: 0.38 },
      };
    }
    case "lift":
      return { body: whole, firm: `M${i} ${i}L${w - i} ${h - i}M${w - i} ${i}L${i} ${h - i}`, fine: box(0.16, 0.16, w - 0.32, h - 0.32), words: { x: cx, y: cy, room: w - 0.6, size: 0.4 } };
    case "toilets": {
      const stalls = spread(i, w - i, 1);
      return {
        body: whole,
        firm: stalls.slice(1).map((x) => `M${x - 0.5} ${i}V${h * 0.5}`).join(""),
        furniture: stalls.map((x, n) => (n === stalls.length - 1 && n > 0 ? { is: "basin", x, y: 0.42, w: 0.52 } : { is: "toilet", x, y: 0.5, w: 0.46 })),
        words: { x: cx, y: h * 0.74, room: w - 0.3, size: 0.38 },
      };
    }
    case "kitchen":
      return {
        body: whole,
        firm: `M${i} 0.86H${w - i}`,
        furniture: [
          { is: "hob", x: 0.62, y: 0.48, w: 0.9 },
          { is: "sink", x: cx + 0.12, y: 0.46, w: 0.92 },
          ...(w >= 3 ? [{ is: "fridge" as const, x: w - 0.48, y: 0.46, w: 0.68 }] : []),
        ],
        words: { x: cx, y: h * 0.72, room: w - 0.3, size: 0.4 },
      };
    case "pillar":
      return { body: whole, firm: `M${i} ${i}L${w - i} ${h - i}M${w - i} ${i}L${i} ${h - i}`, words: { x: cx, y: cy, room: w - 0.2, size: 0.3 } };
  }
}

function Furniture({ is, x, y, w, turn = 0 }: Piece) {
  const { box: [left, top, wide, high], layers }: HallSymbol = HALL_SYMBOLS[is];
  const scale = w / wide;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale}) translate(${-left - wide / 2} ${-top - high / 2})`}>
      {layers.map(({ ink, d, matrix }, i) => (
        <path key={i} d={d} transform={matrix} strokeWidth={ink ? undefined : (DELICATE[is] ?? FURNITURE_LINE) / scale} style={ink ? { fill: INK, stroke: "none" } : { fill: PAPER }} />
      ))}
    </g>
  );
}

function ArtLines({ art }: { art: Art }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round" style={{ stroke: INK }} fill="none">
      <path d={art.body} fill={PAPER} strokeWidth={FIRM * 1.3} />
      {art.fine ? <path d={art.fine} strokeWidth={FINE} opacity={0.65} /> : null}
      {art.firm ? <path d={art.firm} strokeWidth={FIRM * 0.8} /> : null}
      {art.dashed ? <path d={art.dashed} strokeWidth={FINE} strokeDasharray="0.08 0.06" /> : null}
      {art.furniture?.map((piece, i) => <Furniture key={i} {...piece} />)}
    </g>
  );
}

/** A thing on its own, to choose by. */
export function ThingPicture({ kind, className }: { kind: ThingKind; className?: string }) {
  const { w, h } = THING_SIZE[kind];
  return (
    <svg aria-hidden viewBox={kind === "entrance" ? "-0.3 -0.4 2.6 1.6" : `0 0 ${kind === "cake" || kind === "gifts" ? 1 : w} ${kind === "music" ? h - 0.4 : h}`} className={cn("block", className)}>
      {kind === "entrance" ? <DoorArt length={2} /> : <ArtLines art={artOf(kind, w, h)} />}
    </svg>
  );
}

/** Turns a door drawn in a top wall into one in the wall it is in. */
const DOOR_TURN: Record<Side, (box: Box) => string> = {
  top: () => "",
  bottom: ({ h }) => `matrix(1 0 0 -1 0 ${h})`,
  left: () => "matrix(0 1 1 0 0 0)",
  right: ({ w }) => `matrix(0 1 -1 0 ${w} 0)`,
};
/** Names of doors stand outside the wall, clear of it. */
const DOOR_NAME: Record<Side, (box: Box) => string> = {
  top: ({ w }) => `translate(${w / 2} -0.5)`,
  bottom: ({ w, h }) => `translate(${w / 2} ${h + 0.78})`,
  left: ({ h }) => `translate(-0.5 ${h / 2}) rotate(-90)`,
  right: ({ w, h }) => `translate(${w + 0.5} ${h / 2}) rotate(90)`,
};

/** How thick the walls are. */
const WALL = 0.3;

/** A gap in a top wall with its two doors open into the room, and the quarter circles they swing through. */
function DoorArt({ length }: { length: number }) {
  const [half, leaf] = [length / 2, Math.min(0.9, length / 2)];
  return (
    <g fill="none" style={{ stroke: INK }} strokeLinecap="round">
      <path d={box(0, -WALL - 0.04, length, WALL + 0.08)} fill={PAPER} stroke="none" />
      <path d={`M0 ${-WALL - 0.08}V0.04M${length} ${-WALL - 0.08}V0.04`} strokeWidth={HARD} />
      <path d={`M0 ${-WALL / 2}H${length}M0 ${leaf}A${half} ${leaf} 0 0 0 ${half} 0M${length} ${leaf}A${half} ${leaf} 0 0 1 ${half} 0`} strokeWidth={FINE * 1.3} />
      <path d={`${box(0, 0, 0.07, leaf)}${box(length - 0.07, 0, 0.07, leaf)}`} fill={PAPER} strokeWidth={FIRM} />
    </g>
  );
}

const ThingFigure = memo(function ThingFigure({ thing, side, away }: { thing: Thing; side: Side; /** Stands against the right wall, so its back goes there. */ away: boolean }) {
  const name = thingName(thing);
  if (thing.kind === "entrance") {
    return (
      <>
        <g transform={DOOR_TURN[side](thing)}>
          <DoorArt length={Math.max(thing.w, thing.h)} />
        </g>
        <text transform={DOOR_NAME[side](thing)} textAnchor="middle" fontSize={0.4} className="font-semibold" style={{ fill: INK }}>
          {name}
        </text>
      </>
    );
  }
  // Stairs and dance floors look the same whichever way they lie; the rest turns with its longer side.
  const upright = thing.h > thing.w && thing.kind !== "stairs" && thing.kind !== "dance";
  const [w, h] = upright ? [thing.h, thing.w] : [thing.w, thing.h];
  const art = artOf(thing.kind, w, h);
  const { words } = art;
  const size = Math.max(0.16, Math.min(words.size, Math.max(0.3, words.room) / (name.length * 0.55)));
  const wide = name.length * size * 0.53;
  return (
    <g transform={upright ? (away ? `translate(${thing.w} 0) rotate(90)` : `translate(0 ${thing.h}) rotate(-90)`) : undefined}>
      <ArtLines art={art} />
      {thing.kind === "pillar" && !thing.label ? null : (
        <>
          <rect x={words.x - wide / 2 - size * 0.25} y={words.y - size * 0.62} width={wide + size * 0.5} height={size * 1.24} fill={PAPER} />
          <text x={words.x} y={words.y + size * 0.34} textAnchor="middle" fontSize={size} className="font-ceremony font-semibold" style={{ fill: INK }}>
            {name}
          </text>
        </>
      )}
    </g>
  );
});

/* ---------------------------------------------------------------- the floor */

/** What plans draw for each floor, in the lightest pencil. It repeats every four steps by two. */
const GROUND: Record<Floor["surface"], string> = {
  wood: "M0 0.25H4M0 0.5H4M0 0.75H4M0 1H4M0 1.25H4M0 1.5H4M0 1.75H4M0 2H4M1 0V0.25M3 0.25V0.5M0.4 0.5V0.75M2 0.75V1M3.4 1V1.25M1.5 1.25V1.5M2.7 1.5V1.75M0.8 1.75V2",
  carpet: Array.from({ length: 32 }, (_, i) => `M${(i % 8) * 0.5 + (Math.floor(i / 8) % 2) * 0.25 + 0.1} ${Math.floor(i / 8) * 0.5 + 0.25}h0.05`).join(""),
  tiles: "M0 0H4M0 1H4M0 0V2M1 0V2M2 0V2M3 0V2",
  grass: Array.from({ length: 10 }, (_, i) => `M${(i * 1.37) % 3.8} ${((i * 0.83) % 1.7) + 0.24}l-0.06 -0.15m0.1 0.15v-0.2m0.04 0.2l0.06 -0.15`).join(""),
};

/** A piece of the floor, to choose one by. */
export const SurfaceSwatch = memo(function SurfaceSwatch({ surface }: { surface: Floor["surface"] }) {
  return (
    <svg aria-hidden viewBox="0 0 2.6 1.6" preserveAspectRatio="xMidYMid slice" className="block h-12 w-full rounded-sm bg-paper">
      <path d={GROUND[surface]} fill="none" strokeWidth={0.03} strokeLinecap="round" style={{ stroke: INK }} opacity={0.6} />
    </svg>
  );
});

/** One run of wall as a path, drawn `out` steps outside the floor. */
function runPath(corners: readonly Spot[], out: number): string {
  const moved = corners.map((corner, i) => {
    const before = corners.at(i - 1)!;
    const after = corners[(i + 1) % corners.length]!;
    // The room is on the right hand of every wall, so outside is on the left of both that meet here.
    const [ax, ay] = [Math.sign(corner.x - before.x), Math.sign(corner.y - before.y)];
    const [bx, by] = [Math.sign(after.x - corner.x), Math.sign(after.y - corner.y)];
    return `${corner.x + out * (ay + by)} ${corner.y - out * (ax + bx)}`;
  });
  return `M${moved.join("L")}Z`;
}
/** A pencil line runs a little past the corner it was meant to stop at. */
const overshoot = (corners: readonly Spot[]) =>
  corners
    .map((from, i) => {
      const to = corners[(i + 1) % corners.length]!;
      const [dx, dy] = [Math.sign(to.x - from.x), Math.sign(to.y - from.y)];
      const [ox, oy] = [dy * WALL, -dx * WALL];
      return `M${from.x + ox - dx * 0.62} ${from.y + oy - dy * 0.62}L${to.x + ox + dx * 0.62} ${to.y + oy + dy * 0.62}`;
    })
    .join("");

/** The room itself: floor, hatched walls, and how big it is. */
const Room = memo(function Room({ parts, surface, id, measured, paper }: { parts: Floor["parts"]; surface: Floor["surface"]; id: string; measured: boolean; paper: boolean }) {
  const { runs, floor, all } = useMemo(() => {
    const runs = wallsOf({ parts });
    return { runs, floor: runs.map((run) => runPath(run, 0)).join(""), all: boundsOf({ parts }) };
  }, [parts]);
  const tick = (x: number, y: number) => `M${x - 0.12} ${y + 0.12}L${x + 0.12} ${y - 0.12}`;
  const [left, top, right, bottom] = [all.x, all.y, all.x + all.w, all.y + all.h];
  const off = 1.45;
  return (
    <g fill="none" style={{ stroke: INK }}>
      <defs>
        <pattern id={`${id}-ground`} width={4} height={2} patternUnits="userSpaceOnUse">
          <path d={GROUND[surface]} fill="none" strokeWidth={FINE} strokeLinecap="round" style={{ stroke: INK }} opacity={0.32} />
        </pattern>
        <pattern id={`${id}-hatch`} width={0.16} height={0.16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V0.16" strokeWidth={0.05} style={{ stroke: INK }} />
        </pattern>
      </defs>
      <path d={floor} fill={PAPER} fillRule="evenodd" stroke="none" />
      {paper ? null : <path d={floor} fill={`url(#${id}-ground)`} fillRule="evenodd" stroke="none" />}
      {runs.map((run, i) => (
        <path key={i} d={runPath(run, WALL) + runPath(run, 0)} fill={`url(#${id}-hatch)`} fillRule="evenodd" strokeWidth={HARD} strokeLinejoin="miter" />
      ))}
      <path d={runs.map(overshoot).join("")} strokeWidth={FINE} opacity={0.7} />
      {measured ? (
        <>
          <path d={`M${left} ${top - off}H${right}M${left - off} ${top}V${bottom}M${left} ${top - 0.55}V${top - off - 0.2}M${right} ${top - 0.55}V${top - off - 0.2}M${left - 0.55} ${top}H${left - off - 0.2}M${left - 0.55} ${bottom}H${left - off - 0.2}`} strokeWidth={FINE} />
          <path d={tick(left, top - off) + tick(right, top - off) + tick(left - off, top) + tick(left - off, bottom)} strokeWidth={FIRM * 1.3} />
          <g textAnchor="middle" fontSize={0.4} stroke="none" className="font-medium tabular-nums" style={{ fill: INK }}>
            <text x={(left + right) / 2} y={top - off - 0.16}>
              {feet(all.w)} ft
            </text>
            <text transform={`translate(${left - off - 0.16} ${(top + bottom) / 2}) rotate(-90)`}>{feet(all.h)} ft</text>
          </g>
        </>
      ) : null}
    </g>
  );
});

/** No family has a colour of its own, so the tops stay white. */
const PLAIN: readonly string[] = [];

/** Something picked up, and where it would come down. The editor moves the thing itself along with the pointer. */
export type Lifted = { id: string; land: Box | null };

type Flags = { id: string; name: string; x: number; y: number; w: number; h: number; editable: boolean; pressable: boolean; on: boolean; up: boolean; tabbable: boolean; onPress: (id: string) => void };
type FloorDrawingProps = {
  floor: Pick<Floor, "parts" | "surface" | "things">;
  tables: readonly PlacedTable[];
  taken: ReadonlyMap<string, number>;
  /** Big enough to read how many sit at each table. */
  count: boolean;
  /** Writes how wide and how long the room is beside it. */
  measured?: boolean;
  /** On paper: white table tops and no floor, to save ink. */
  paper?: boolean;
  /** The guest's own table. */
  mine?: string;
  /** Presses a table. In the editor, which takes the pointer itself, this is for the keyboard. */
  onPress?: (id: string) => void;
  /** Only in the editor, where doors and the rest can be pressed too. */
  editing?: { selected: string | null; lifted: Lifted | null; tabStop: string | undefined };
};

export const placeAt = ({ x, y }: Spot) => `translate(${x}px, ${y}px)`;

/** Anything standing on the floor: where it is, how it is pressed, and whether it is chosen or carried. */
function Item({ id, name, x, y, w, h, editable, pressable, on, up, tabbable, onPress, children }: Flags & { children: ReactNode }) {
  return (
    <g
      data-item={id}
      style={{ transform: placeAt({ x, y }) } as CSSProperties}
      className={cn("group/item outline-none", up ? "opacity-70" : editable && "transition-transform duration-(--duration-base) ease-(--ease-out)", editable ? (up ? "cursor-grabbing" : "cursor-grab") : pressable && "cursor-pointer")}
      {...(pressable
        ? {
            role: "button",
            tabIndex: tabbable ? 0 : -1,
            "aria-label": name,
            "aria-pressed": editable ? on : undefined,
            onClick: editable ? undefined : () => onPress(id),
            onKeyDown: (event: KeyboardEvent) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onPress(id);
            },
          }
        : {})}
    >
      {/* Takes the press between the chairs, and shows what is chosen. */}
      <rect x={0} y={0} width={w} height={h} strokeWidth={0.045} strokeDasharray={on ? "0.16 0.1" : undefined} className={cn("fill-transparent stroke-transparent", pressable && "group-hover/item:stroke-betel/40 group-focus-visible/item:stroke-focus-ring", on && "fill-young/50 stroke-areca group-hover/item:stroke-areca")} />
      {children}
    </g>
  );
}
const TableItem = memo(function TableItem({ table, taken, count, paper, mine, ...flags }: Flags & { table: PlacedTable; taken: number; count: boolean; paper: boolean; mine: boolean }) {
  return (
    <Item {...flags}>
      <TableFigure table={table} taken={taken} name={table.label} count={count} paint={paper ? PLAIN : undefined} mine={mine} />
    </Item>
  );
});
const ThingItem = memo(function ThingItem({ thing, side, away, ...flags }: Flags & { thing: Thing; side: Side; away: boolean }) {
  return (
    <Item {...flags}>
      <ThingFigure thing={thing} side={side} away={away} />
    </Item>
  );
});

/** One floor: the room with its walls and doors, and what stands in it. */
export function FloorDrawing({ floor, tables, taken, count, measured = false, paper = false, mine, onPress, editing }: FloorDrawingProps) {
  const id = useId().replace(/\W/g, "");
  const lifted = editing?.lifted;
  const editable = editing !== undefined;
  // Always the same function, so what didn't change isn't drawn again.
  const latest = useRef(onPress);
  useLayoutEffect(() => {
    latest.current = onPress;
  });
  const press = useMemo(() => (key: string) => latest.current?.(key), []);
  const flags = (key: string, name: string, pressable: boolean) => ({ id: key, name, editable, pressable, on: editing?.selected === key, up: lifted?.id === key, tabbable: !editing || editing.tabStop === key, onPress: press });
  const all = boundsOf(floor);
  return (
    <>
      <Room parts={floor.parts} surface={floor.surface} id={id} measured={measured} paper={paper} />
      {floor.things.map((thing) => {
        // A door turns to the wall it is nearest to while it is carried.
        const land = thing.kind === "entrance" && lifted?.id === thing.id ? lifted.land : null;
        const shown = land ? { ...thing, w: land.w, h: land.h } : thing;
        return <ThingItem key={thing.id} thing={shown} side={doorSide(floor, land ?? thing)} away={thing.x + thing.w === all.x + all.w} x={thing.x} y={thing.y} w={shown.w} h={shown.h} {...flags(thing.id, thingName(thing), editable)} />;
      })}
      {tables.map((table) => {
        const sitting = taken.get(table.id) ?? 0;
        const { w, h } = tableSize(table);
        return <TableItem key={table.id} table={table} taken={sitting} count={count} paper={paper} mine={table.id === mine} x={table.x} y={table.y} w={w} h={h} {...flags(table.id, `${table.label}, ${sitting} of ${table.seats} seats taken, ${freeWords(table.seats - sitting).toLowerCase()}`, onPress !== undefined)} />;
      })}
      {lifted?.land ? <rect x={lifted.land.x} y={lifted.land.y} width={lifted.land.w} height={lifted.land.h} fill="var(--areca)" fillOpacity={0.08} strokeWidth={0.05} strokeDasharray="0.16 0.1" stroke="var(--areca)" pointerEvents="none" /> : null}
    </>
  );
}

const KEY: { fill: Fill; words: string }[] = [
  { fill: "empty", words: "Empty" },
  { fill: "room", words: "Has room" },
  { fill: "full", words: "Full" },
  { fill: "over", words: "Too many" },
];

/** What the colours mean. Only those in use are listed. */
export function FillKey({ used, className }: { used: ReadonlySet<Fill>; className?: string }) {
  return (
    <ul aria-label="Colours" className={cn("flex flex-wrap gap-x-4 gap-y-1 text-label font-medium", className)}>
      {KEY.filter(({ fill }) => used.has(fill)).map(({ fill, words }) => (
        <li key={fill} className="flex items-center gap-1.5">
          <span className="size-3.5 rounded-full border border-betel/40" style={{ background: TOP[fill].fill }} />
          {words}
        </li>
      ))}
    </ul>
  );
}
