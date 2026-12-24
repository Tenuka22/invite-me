import type { CSSProperties, Ref } from "react";

import "./jewellery.css";

/*
 * A Kandyan bride's jewellery, drawn from geometry on a card 390 units wide.
 * Headpiece: the nalalpatiya, a chain down the parting and a band that dips to a pendant on the brow, with
 * the sun and the moon (ira-handa) worn on either side. Necklaces: the seven of the maala hatha, each with
 * its own link, hanging from the shoulders in tiers. Padakkam: the pendant they end in.
 */

const W = 390;
const MID = W / 2;
type Point = readonly [number, number];
type Spot = { x: number; y: number; deg: number };

const n = (v: number) => v.toFixed(2);
const oval = (x: number, y: number, rx: number, ry: number, deg = 0) => {
  const a = (deg * Math.PI) / 180;
  const dx = Math.cos(a) * rx;
  const dy = Math.sin(a) * rx;
  return `M${n(x - dx)} ${n(y - dy)}A${rx} ${ry} ${n(deg)} 1 0 ${n(x + dx)} ${n(y + dy)}A${rx} ${ry} ${n(deg)} 1 0 ${n(x - dx)} ${n(y - dy)}Z`;
};
/** A point `out` units off a spot, square to its line (down, for a hanging strand). */
const off = (s: Spot, out: number): Point => {
  const a = ((s.deg + 90) * Math.PI) / 180;
  return [s.x + Math.cos(a) * out, s.y + Math.sin(a) * out];
};
/** A pointed leaf hanging from a spot. */
const drop = (s: Spot, w: number, h: number) => {
  const a = ((s.deg + 90) * Math.PI) / 180;
  const at = (along: number, side: number) => `${n(s.x + Math.cos(a) * along - Math.sin(a) * side)} ${n(s.y + Math.sin(a) * along + Math.cos(a) * side)}`;
  return `M${at(0, 0)}C${at(h * 0.3, w)} ${at(h * 0.75, w)} ${at(h, 0)}C${at(h * 0.75, -w)} ${at(h * 0.3, -w)} ${at(0, 0)}Z`;
};

/** Even spots along a polyline. */
function along(points: readonly Point[], pitch: number): Spot[] {
  const spots: Spot[] = [];
  let next = pitch / 2;
  let run = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]!;
    const [bx, by] = points[i]!;
    const len = Math.hypot(bx - ax, by - ay);
    while (len > 0 && run + len >= next) {
      const t = (next - run) / len;
      spots.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, deg: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI });
      next += pitch;
    }
    run += len;
  }
  return spots;
}

/** One kind of link: the gold it is cast in, where the light catches it, and any stone set in it. */
type Link = { pitch: number; gold: (s: Spot) => string; light: (s: Spot) => string; gem?: (s: Spot, i: number) => string };
const glint = (s: Spot, r: number, lift = r * 0.35) => oval(s.x - lift, s.y - lift, r * 0.42, r * 0.3, -35);

const LINKS: Record<string, Link> = {
  // Karapati: the flat throatlet, a band of set stones over a fringe.
  throat: {
    pitch: 8.6,
    gold: (s) => `${oval(s.x, s.y, 4.1, 3.7, s.deg)}${drop({ ...s, x: off(s, 3)[0], y: off(s, 3)[1] }, 2, 6)}`,
    light: (s) => glint(s, 3.6, 1.9),
    gem: (s) => oval(s.x, s.y, 1.9, 1.7, s.deg),
  },
  // Pethi malaya: petals laid side by side.
  petal: { pitch: 5.4, gold: (s) => drop({ ...s, x: off(s, -3.4)[0], y: off(s, -3.4)[1] }, 3.4, 8.6), light: (s) => oval(s.x - 0.6, s.y - 0.4, 0.55, 2.2, s.deg) },
  // Gedi malaya: round seed beads.
  seed: { pitch: 5.6, gold: (s) => oval(s.x, s.y, 2.7, 2.7), light: (s) => glint(s, 2.6) },
  // Agasthi malaya: long bud beads with a small bead between.
  bud: {
    pitch: 12.4,
    gold: (s) => `${oval(s.x, s.y, 4.4, 2.3, s.deg)}${oval(s.x + Math.cos((s.deg * Math.PI) / 180) * 6.2, s.y + Math.sin((s.deg * Math.PI) / 180) * 6.2, 1.5, 1.5)}`,
    light: (s) => oval(s.x - 0.7, s.y - 0.8, 2.2, 0.6, s.deg),
  },
  // Coin links, every other one set with a stone.
  coin: { pitch: 8.4, gold: (s) => oval(s.x, s.y, 3.7, 3.7), light: (s) => glint(s, 3.5, 1.8), gem: (s, i) => (i % 2 ? oval(s.x, s.y, 1.8, 1.8) : "") },
  // Palakka malaya: a fine double row.
  fine: {
    pitch: 4.1,
    gold: (s) => `${oval(...off(s, -2), 1.7, 1.7)}${oval(...off(s, 2), 1.7, 1.7)}`,
    light: (s) => oval(off(s, -2)[0] - 0.5, off(s, -2)[1] - 0.5, 0.6, 0.45),
  },
};

function draw(link: Link, spots: readonly Spot[]) {
  return { gold: spots.map(link.gold).join(""), light: spots.map(link.light).join(""), gem: link.gem ? spots.map(link.gem).join("") : "" };
}

/** Gold with weight: a shadow on what lies behind, a dark rim, the metal, then the light. */
function Gold({ gold, light, gem }: { gold: string; light: string; gem?: string }) {
  return (
    <>
      <path d={gold} className="kb-shadow" transform="translate(1.6 3.6)" />
      <path d={gold} className="kb-rim" />
      <path d={gold} className="kb-gold" transform="translate(-0.25 -0.35)" />
      {gem ? <path d={gem} className="kb-gem" /> : null}
      <path d={light} className="kb-light" />
    </>
  );
}

/* ---- Necklaces ---- */

/** How low each strand hangs in the middle. They all leave the same shoulders, so the longer ones hang steeper. */
const KINDS = ["throat", "petal", "seed", "bud", "coin", "seed", "fine"] as const;
export const HANG = [9, 26, 39, 51, 63, 75, 87] as const;
/**
 * Height of a strand at `dx` from the middle: a deep curve on the chest that eases over the shoulders and runs
 * on to the sides, all seven together, so no card is wide enough to show an end.
 */
export const strandY = (low: number, dx: number) => low - (low + 36) * 1.02 * (1 - Math.exp(-((dx / 168) ** 2)));
const STRANDS = KINDS.map((kind, i) => {
  const low = HANG[i]!;
  // Spread from the middle outwards, so the lowest link always sits on the centre line.
  const half = Array.from({ length: 165 }, (_, k): Point => [MID + k * 4, strandY(low, k * 4)]);
  const right = along(half, LINKS[kind]!.pitch);
  const left = right.map((s) => ({ x: W - s.x, y: s.y, deg: -s.deg }));
  return draw(LINKS[kind]!, [...left.reverse(), ...right]);
});
export const LIGHT_THREE: readonly number[] = [0, 3, 6];
const ALL: readonly number[] = KINDS.map((_, i) => i);

/** The tiers of necklaces. `strandRef` hands out each strand so the page can swing it. */
export function Necklaces({ light = false, strandRef }: { light?: boolean; strandRef?: (i: number) => Ref<SVGGElement> }) {
  return (
    <svg viewBox={`0 0 ${W} 190`} className="kb kb-necklaces" aria-hidden="true">
      <GoldDefs />
      {(light ? LIGHT_THREE : ALL).map((i) => (
        <g key={i} className="kb-fall" data-strand={i} style={{ "--i": i } as CSSProperties}>
          <g ref={strandRef?.(i)} className="kb-strand">
            <Gold {...STRANDS[i]!} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** One gradient per page is enough, but each drawing carries its own so a poster works alone. */
function GoldDefs() {
  return (
    <defs>
      <linearGradient id="kb-metal" x1="0" y1="0" x2="0" y2="7" gradientUnits="userSpaceOnUse" spreadMethod="reflect">
        <stop offset="0" stopColor="#f6dc95" />
        <stop offset="0.5" stopColor="#d9aa4c" />
        <stop offset="1" stopColor="#a87326" />
      </linearGradient>
      <radialGradient id="kb-disc" cx="0.36" cy="0.28" r="0.85">
        <stop offset="0" stopColor="#fbe9b4" />
        <stop offset="0.45" stopColor="#dcae52" />
        <stop offset="1" stopColor="#8f5c1b" />
      </radialGradient>
    </defs>
  );
}

/* ---- The padakkam ---- */

const spokes = (count: number, r: number, shape: (s: Spot, i: number) => string, turn = 0) =>
  Array.from({ length: count }, (_, i) => {
    const deg = (i * 360) / count + turn;
    const a = (deg * Math.PI) / 180;
    return shape({ x: Math.cos(a) * r, y: Math.sin(a) * r, deg: deg - 90 }, i);
  }).join("");
const PENDANT = {
  back: spokes(20, 42, (s) => drop(s, 5, 15), 9),
  front: spokes(20, 41, (s) => drop(s, 5, 12.5)),
  veins: spokes(20, 44, (s) => oval(s.x, s.y, 0.5, 2.8, s.deg)),
  beads: spokes(40, 40.5, (s) => oval(s.x, s.y, 2, 2)),
  beadLight: spokes(40, 40.5, (s) => glint(s, 2.2)),
  gems: spokes(4, 48, (s) => oval(s.x, s.y, 2.4, 3.6, s.deg), 45),
};
/** The great pendant: petals and a beaded rim round a plain gold face, which carries the date. */
export function Padakkam() {
  return (
    <svg viewBox="-60 -60 120 120" className="kb" aria-hidden="true">
      <GoldDefs />
      {[4, 2, 0].map((r) => (
        <circle key={r} r={52 + r} cx={2} cy={7} className="kb-shadow kb-soft" />
      ))}
      <path d={PENDANT.back} className="kb-rim" />
      <path d={PENDANT.front} className="kb-rim" transform="translate(0.5 0.9)" />
      <path d={PENDANT.front} fill="url(#kb-disc)" />
      <path d={PENDANT.veins} className="kb-light" />
      <path d={PENDANT.gems} className="kb-gem" />
      <circle r={42} className="kb-rim" />
      <path d={PENDANT.beads} className="kb-gold" />
      <path d={PENDANT.beadLight} className="kb-light" />
      <circle r={37.4} className="kb-rim" />
      <circle r={36.6} className="kb-face" />
      <path d="M-30 -21A36.6 36.6 0 0 1 21 -30" className="kb-arc" />
    </svg>
  );
}

/* ---- The headpiece ---- */

const cubic = (a: Point, b: Point, c: Point, d: Point): Point[] =>
  Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const s = 1 - t;
    return [0, 1].map((k) => s ** 3 * a[k]! + 3 * s * s * t * b[k]! + 3 * s * t * t * c[k]! + t ** 3 * d[k]!) as unknown as Point;
  });
const mirror = (s: Spot): Spot => ({ x: W - s.x, y: s.y, deg: -s.deg });
const both = (spots: readonly Spot[]) => [...spots, ...spots.map(mirror)];
/** The hair and the band that edges it. `brow` runs from the pendant on the brow, up over the hair and down to the right. */
function dress(brow: readonly Point[], apart: number) {
  const [endX, endY] = brow.at(-1)!;
  const plates = both(along(brow, 13));
  const fringe = both(along(brow, 6.5));
  return {
    /** How far the sun and the moon sit from the parting. */
    apart,
    hair: `M${brow.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}V-60H${n(W - endX)}V${n(endY)}L${[...brow].reverse().map(([x, y]) => `${n(W - x)} ${n(y)}`).join("L")}Z`,
    band: {
      gold: `${plates.map((s) => oval(s.x, s.y, 5.7, 4.6, s.deg)).join("")}${fringe.map((s) => oval(...off(s, -5.6), 1.6, 1.6)).join("")}`,
      light: plates.map((s) => glint(s, 4.4, 2.4)).join(""),
      gem: plates.map((s, i) => oval(s.x, s.y, i % 2 ? 2.3 : 2.9, 2.1, s.deg)).join(""),
    },
    drops: {
      gold: fringe.map((s, i) => drop({ x: off(s, 4.4)[0], y: off(s, 4.4)[1], deg: s.deg * 0.35 }, i % 2 ? 1.7 : 2.2, i % 2 ? 7 : 10.5)).join(""),
      light: fringe.map((s) => oval(off(s, 8)[0] - 0.5, off(s, 8)[1], 0.45, 1.6)).join(""),
    },
  };
}
/** A card's headpiece ends at the temples. */
const CLOSE = dress([...cubic([MID, 100], [208, 74], [246, 58], [292, 64]), ...cubic([292, 64], [336, 70], [372, 104], [398, 166]).slice(1)], 107);
/** A computer screen's runs on past both sides, over the names side by side. */
const BROAD = dress([...cubic([MID, 100], [MID + 16, 74], [MID + 80, 59], [MID + 190, 60]), ...cubic([MID + 190, 60], [MID + 330, 61.3], [MID + 430, 92], [MID + 690, 215]).slice(1)], 204);
const PARTING = Array.from({ length: 9 }, (_, i): Spot => ({ x: MID, y: -4 + i * 11, deg: 0 }));
const CHAIN = {
  gold: PARTING.map((s) => `${oval(s.x, s.y, 4.6, 4.6)}${oval(s.x - 6.6, s.y + 5.5, 1.7, 1.7)}${oval(s.x + 6.6, s.y + 5.5, 1.7, 1.7)}${oval(s.x, s.y + 5.5, 1.5, 1.5)}`).join(""),
  light: PARTING.map((s) => glint(s, 4.2, 2.2)).join(""),
  gem: PARTING.map((s) => oval(s.x, s.y, 2.2, 2.2)).join(""),
};
const SUN = { rays: spokes(16, 13, (s) => drop(s, 2.6, 8)), beads: spokes(16, 12, (s) => oval(s.x, s.y, 1.3, 1.3)) };
const MOON = { rim: spokes(24, 17.6, (s) => oval(s.x, s.y, 2, 2)), crescent: "M4.5 -10.5A11 11 0 1 0 10.5 5.2A8.8 8.8 0 1 1 4.5 -10.5Z" };

/** The bride's hair and everything she wears on it, across the top of the card. */
export function Headpiece({ broad = false }: { broad?: boolean }) {
  const { hair, band, drops, apart } = broad ? BROAD : CLOSE;
  return (
    <svg viewBox={`0 0 ${W} 170`} className={broad ? "kb kb-broad" : "kb"} aria-hidden="true">
      <GoldDefs />
      {[10, 6, 3].map((y) => (
        <path key={y} d={hair} className="kb-shadow kb-soft" transform={`translate(0 ${y})`} />
      ))}
      <path d={hair} className="kb-hair" />
      <Gold {...drops} />
      <Gold {...band} />
      <Gold {...CHAIN} />
      <g transform={`translate(${MID - apart} 33)`}>
        <circle r={16} cx={1.5} cy={4} className="kb-shadow" />
        <path d={SUN.rays} className="kb-rim" />
        <path d={SUN.rays} className="kb-gold" transform="translate(-0.3 -0.4)" />
        <circle r={14} fill="url(#kb-disc)" />
        <path d={SUN.beads} className="kb-rim" />
        <circle r={7} className="kb-gem" />
        <circle r={2} cx={-2.4} cy={-2.6} className="kb-light" />
      </g>
      <g transform={`translate(${MID + apart} 33)`}>
        <circle r={19} cx={1.5} cy={4} className="kb-shadow" />
        <path d={MOON.rim} className="kb-gold" />
        <circle r={16.4} className="kb-rim" />
        <circle r={15.4} fill="url(#kb-disc)" />
        <path d={MOON.crescent} className="kb-gem" />
      </g>
      <g transform={`translate(${MID} 101)`}>
        <path d={spokes(10, 6.5, (s) => drop(s, 3.6, 8.5))} className="kb-shadow" transform="translate(1.4 4)" />
        <path d={spokes(10, 6.5, (s) => drop(s, 3.6, 8.5))} className="kb-rim" />
        <path d={spokes(10, 6.5, (s) => drop(s, 3.4, 8))} fill="url(#kb-disc)" />
        <circle r={7.4} className="kb-gold" />
        <circle r={5.2} className="kb-gem" />
        <circle r={1.5} cx={-1.8} cy={-2} className="kb-light" />
        <path d={drop({ x: 0, y: 15, deg: 0 }, 3, 11)} className="kb-pearl" />
      </g>
    </svg>
  );
}
