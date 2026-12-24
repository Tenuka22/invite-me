import { type CSSProperties, useId } from "react";

import "./doorway.css";

/*
 * A palace doorway, drawn from geometry: a painted vine-scroll ground, an arch cut out of
 * it, and a band of rosettes that follows the arch and runs down both jambs. The doorway is 390 units
 * wide; the ground and jambs run far past the drawing, so whatever holds it decides where they end.
 */

export type ArchShape = "palace" | "bo";
type Point = readonly [number, number];
type Curve = readonly [Point, Point, Point];

const W = 390;
const JAMB = 26;
const FAR = 4000;
/** Rosettes sit this far outside the opening, this far apart. */
const BAND = 11;
const PITCH = 15;

/** The left half of each opening, from the springing point up to the tip. */
const ARCHES: Record<ArchShape, { start: Point; curves: readonly Curve[] }> = {
  palace: {
    start: [JAMB, 196],
    curves: [
      [[JAMB, 146], [44, 106], [80, 104]],
      [[62, 68], [96, 40], [138, 54]],
      [[140, 34], [176, 40], [W / 2, 18]],
    ],
  },
  bo: {
    start: [JAMB, 196],
    curves: [
      [[JAMB, 106], [96, 94], [144, 68]],
      [[168, 52], [184, 38], [W / 2, 18]],
    ],
  },
};

const n = (v: number) => v.toFixed(2);

function openingPath({ start, curves }: (typeof ARCHES)[ArchShape]) {
  const left = curves.map((c) => `C${c.map(([x, y]) => `${x} ${y}`).join(" ")}`).join("");
  const right = curves
    .map(([a, b], i) => {
      const to = i === 0 ? start : curves[i - 1]![2];
      return `C${[b, a, to].map(([x, y]) => `${W - x} ${y}`).join(" ")}`;
    })
    .reverse()
    .join("");
  return `M${start[0]} ${FAR}V${start[1]}${left}${right}V${FAR}Z`;
}

/** Evenly spaced points just outside the left half of the arch, from the springing point to the tip. */
function rosettesFor({ start, curves }: (typeof ARCHES)[ArchShape]): Point[] {
  const points: Point[] = [];
  let from = start;
  let last: Point | null = null;
  let travelled = 0;
  let next = PITCH / 2;
  for (const [a, b, to] of curves) {
    for (let i = 1; i <= 80; i++) {
      const t = i / 80;
      const s = 1 - t;
      const at = (k: 0 | 1) => s ** 3 * from[k] + 3 * s * s * t * a[k] + 3 * s * t * t * b[k] + t ** 3 * to[k];
      const slope = (k: 0 | 1) => 3 * s * s * (a[k] - from[k]) + 6 * s * t * (b[k] - a[k]) + 3 * t * t * (to[k] - b[k]);
      const len = Math.hypot(slope(0), slope(1)) || 1;
      const p: Point = [at(0) + (slope(1) / len) * BAND, at(1) - (slope(0) / len) * BAND];
      if (last) travelled += Math.hypot(p[0] - last[0], p[1] - last[1]);
      last = p;
      // The band folds over itself at each inward point of the arch, so skip any spot already taken.
      if (travelled >= next && p[0] < W / 2 - PITCH / 2 && !points.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < PITCH * 0.86)) {
        points.push(p);
        next = travelled + PITCH;
      }
    }
    from = to;
  }
  return points;
}

const SHAPES = Object.fromEntries(
  (Object.keys(ARCHES) as ArchShape[]).map((k) => [k, { path: openingPath(ARCHES[k]), rosettes: rosettesFor(ARCHES[k]) }]),
) as Record<ArchShape, { path: string; rosettes: Point[] }>;

const circle = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const ring = (count: number, r: number, size: number, x = 0, y = 0) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return circle(x + Math.cos(a) * r, y + Math.sin(a) * r, size);
  }).join("");
const ROSETTE = `${ring(8, 3.9, 1.75)}${circle(0, 0, 1.7)}`;

/** One curl of the vine: over the top of its hump and in to a flower, leaves thrown outward. */
function curl(cx: number, cy: number, flip: 1 | -1) {
  const at = (t: number) => {
    const a = Math.PI * (1 + 2.9 * t);
    const r = 23 - 15.5 * t;
    return { a, x: cx + Math.cos(a) * r * 1.04, y: cy + flip * Math.sin(a) * r };
  };
  const stem = `M${Array.from({ length: 41 }, (_, i) => {
    const p = at(i / 40);
    return `${n(p.x)} ${n(p.y)}`;
  }).join("L")}`;
  const leaves = [0.06, 0.17, 0.28, 0.39, 0.5, 0.62, 0.75, 0.88]
    .map((t, i) => {
      const p = at(t);
      const turn = p.a + 0.95;
      const len = 14 - i * 1.15;
      const tip = [p.x + Math.cos(turn) * len, p.y + flip * Math.sin(turn) * len] as const;
      const side = (k: number) => {
        const b = turn + k;
        return `${n(p.x + Math.cos(b) * len * 0.66)} ${n(p.y + flip * Math.sin(b) * len * 0.66)}`;
      };
      return `M${n(p.x)} ${n(p.y)}Q${side(0.95)} ${n(tip[0])} ${n(tip[1])}Q${side(-0.7)} ${n(p.x)} ${n(p.y)}Z`;
    })
    .join("");
  return { stem, fill: `${leaves}${ring(6, 4, 2, cx, cy)}${circle(cx, cy, 1.5)}` };
}
const CURLS = [curl(24, 31, 1), curl(72, 25, -1)];
const VINE_STEMS = CURLS.map((c) => c.stem).join("");
const VINE_FILLS = CURLS.map((c) => c.fill).join("");

function VinePattern({ id, transform }: { id: string; transform?: string }) {
  return (
    <pattern id={id} width={96} height={112} patternUnits="userSpaceOnUse" x={transform ? 0 : 3} patternTransform={transform}>
      {[0, 48, -48].map((x) => (
        <g key={x} transform={`translate(${x} ${x === 0 ? 0 : 56})`}>
          <path d={VINE_STEMS} className="pw-stem" />
          <path d={VINE_FILLS} className="pw-leaf" />
        </g>
      ))}
    </pattern>
  );
}

/** The wall around the opening. `lit` fills the rosettes with bright gold, from the jambs up to the tip. */
export function Doorway({ shape, lit = false }: { shape: ArchShape; lit?: boolean }) {
  const id = useId();
  const { path, rosettes } = SHAPES[shape];
  const total = rosettes.length;
  return (
    <svg viewBox={`0 0 ${W} 200`} className={`pw ${lit ? "is-lit" : ""}`} aria-hidden="true">
      <defs>
        <VinePattern id={`${id}v`} />
        <pattern id={`${id}j`} width={W} height={PITCH} patternUnits="userSpaceOnUse" y={196}>
          {[JAMB - BAND, W - JAMB + BAND].map((x) => (
            <path key={x} d={ROSETTE} transform={`translate(${x} ${PITCH / 2})`} className="pw-rosette" />
          ))}
        </pattern>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={-FAR} y={-FAR} width={FAR * 2 + W} height={FAR * 2}>
          <rect x={-FAR} y={-FAR} width={FAR * 2 + W} height={FAR * 2} fill="#fff" />
          <path d={path} fill="#000" />
        </mask>
        <clipPath id={`${id}c`}>
          <path d={path} />
        </clipPath>
      </defs>
      <g mask={`url(#${id}m)`}>
        <rect x={-FAR} y={-FAR} width={FAR * 2 + W} height={FAR * 2} className="pw-ground" />
        <rect x={-FAR} y={-FAR} width={FAR * 2 + W} height={FAR * 2} fill={`url(#${id}v)`} />
        <path d={path} className="pw-edge" strokeWidth={52} />
        <path d={path} className="pw-band" strokeWidth={49} />
        <path d={path} className="pw-beads" strokeWidth={44} />
        <path d={path} className="pw-band" strokeWidth={39.5} />
        <path d={path} className="pw-edge" strokeWidth={5} />
        <rect x={0} y={196} width={W} height={FAR} fill={`url(#${id}j)`} />
        {/* The rosettes stand proud of the band, so each throws a small shadow. */}
        {rosettes.map(([x, y], i) => (
          <path key={`s${i}`} d={`${circle(x + 0.7, y + 1.8, 5.6)}${circle(W - x + 0.7, y + 1.8, 5.6)}`} className="pw-cast" />
        ))}
        <path d={path} className="pw-glint" strokeWidth={0.7} transform="translate(-0.6 -25.2)" />
        {rosettes.map(([x, y], i) => (
          <g key={i} className="pw-rosette" style={{ "--d": i / total } as CSSProperties}>
            <path d={ROSETTE} transform={`translate(${n(x)} ${n(y)})`} />
            <path d={ROSETTE} transform={`translate(${n(W - x)} ${n(y)})`} />
          </g>
        ))}
      </g>
      <g clipPath={`url(#${id}c)`}>
        {/* The thickness of the wall, seen from inside the arch, with a gilt lip. */}
        <path d={path} className="pw-edge" strokeWidth={17} />
        <path d={path} className="pw-reveal" strokeWidth={14} />
        {/* The wall is thick: its shadow falls down and inward on whatever stands behind the arch. */}
        {[4, 7, 10, 13, 16, 19, 22, 25, 28, 32, 36, 40].map((width) => (
          <path key={width} d={path} className="pw-shade" strokeWidth={width} opacity={0.034} transform="translate(1 6)" />
        ))}
      </g>
    </svg>
  );
}

/** A lotus petal pointing up from the origin. */
const petal = (w: number, h: number) => `M0 0C${-w} ${-h * 0.3} ${-w} ${-h * 0.68} 0 ${-h}C${w} ${-h * 0.68} ${w} ${-h * 0.3} 0 0Z`;
const LOTUS = 24;

/** One door leaf: a carved vine panel, and half of the lotus the two leaves make when shut. */
export function DoorLeaf() {
  const id = useId();
  return (
    <svg viewBox="0 0 178 800" preserveAspectRatio="xMaxYMid slice" className="pw size-full" aria-hidden="true">
      <defs>
        {/* Three whole curls across the carved panel. */}
        <VinePattern id={`${id}v`} transform="translate(17 0) scale(1)" />
      </defs>
      <rect y={-200} width={178} height={1200} className="pw-door" />
      <rect x={13} y={-200} width={152} height={1200} className="pw-ground" />
      <rect x={13} y={-200} width={152} height={1200} fill={`url(#${id}v)`} />
      {/* The carved panel is sunk into the frame: dark under its top-left edge, light along the far one. */}
      <path d="M15.5 -200V1000M20 -200V1000" className="pw-shade" strokeWidth={5} opacity={0.22} />
      <path d="M166.4 -200V1000M1 -200V1000" className="pw-glint" strokeWidth={0.7} />
      <path d="M13 -200V1000M17 -200V1000M161 -200V1000M165 -200V1000M177.2 -200V1000" className="pw-edge" strokeWidth={1.2} />
      <g transform="translate(178 400)">
        {[8, 5, 2].map((spread) => (
          <circle key={spread} r={128 + spread} cy={7} className="pw-cast" style={{ opacity: 0.16 }} />
        ))}
        <circle r={128} className="pw-door" />
        <circle r={128} className="pw-edge" strokeWidth={1.4} />
        <circle r={124} className="pw-edge" strokeWidth={0.7} />
        {Array.from({ length: LOTUS }, (_, i) => (
          <path key={`b${i}`} d={petal(10, 38)} transform={`rotate(${((i + 0.5) * 360) / LOTUS}) translate(0 -82)`} className="pw-petal-back" />
        ))}
        {Array.from({ length: LOTUS }, (_, i) => (
          <path key={i} d={petal(11, 34)} transform={`rotate(${(i * 360) / LOTUS}) translate(0 -80)`} className="pw-petal" />
        ))}
        {Array.from({ length: LOTUS }, (_, i) => (
          <path key={`g${i}`} d="M-4.5 -9Q-6 -20 0 -30" transform={`rotate(${(i * 360) / LOTUS}) translate(0 -80)`} className="pw-glint" strokeWidth={0.9} />
        ))}
        <circle r={82} className="pw-door" />
        <circle r={82} className="pw-edge" strokeWidth={1.6} />
      </g>
    </svg>
  );
}
