import { type ReactNode, useId } from "react";

import { CUT } from "./cuts";
import paper from "./paper.webp";
import "./scene.css";

/*
 * Beira Lake as a paper theatre: sheets stand one behind another and the evening is what shows through.
 * Scene units: x = 0 is the middle, y = 0 is the far waterline. The view box is 390 wide, 215 of sky and
 * 70 of water; sheets run past it so the card can be any shape. The light comes from the upper left.
 */

const VIEW = "-195 -215 390 285";
/** How far the sheets run past the middle: sideways, up past the words, and down under the buttons. */
const SIDE = 768;
const UP = 1200;
const DOWN = 720;

type Point = readonly [number, number];

/** A smooth closed line through the points. */
function smooth(points: readonly Point[]) {
  const n = points.length;
  const at = (i: number) => points[(i + n) % n]!;
  const f = (v: number) => v.toFixed(1);
  return `M${f(points[0]![0])} ${f(points[0]![1])}${points
    .map((p, i) => {
      const [a, , c, d] = [at(i - 1), p, at(i + 1), at(i + 2)];
      return `C${f(p[0] + (c[0] - a[0]) / 6)} ${f(p[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - p[0]) / 6)} ${f(c[1] - (d[1] - p[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
    })
    .join("")}Z`;
}

/** The hole in a sky sheet: an oval pulled about like the edge of a cloud bank. */
function opening(cx: number, cy: number, rx: number, ry: number, turn: number) {
  return smooth(
    Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      const r = 1 + 0.055 * Math.sin(3 * a + turn) + 0.04 * Math.sin(5 * a + turn * 2.3) + 0.022 * Math.sin(9 * a + turn * 1.7);
      return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r] as const;
    }),
  );
}

/** The same hole on a wide card: it comes in low from the left under the words, climbs round the sun and runs out at the right. */
const sweep = (edge: readonly Point[]) => smooth([[-240, 45], [-240, edge[0]![1]], ...edge, [240, edge.at(-1)![1]], [240, 45]]);

/** The sky from the farthest sheet to the nearest. The holes are centred on the sun and drift to the middle. */
const SKY = [
  { name: "s3", depth: 0.12, rise: 5, hole: opening(-48, -72, 82, 70, 0.4), wide: smooth([[30, 40], [28, -28], [38, -62], [35, -98], [50, -128], [72, -142], [94, -151], [118, -141], [136, -118], [150, -92], [146, -56], [160, -22], [158, 40]]) },
  { name: "s2", depth: 0.2, rise: 6, hole: opening(-40, -66, 126, 98, 1.9), wide: sweep([[-160, -10], [-90, -13], [-30, -10], [8, -22], [22, -54], [19, -92], [30, -128], [54, -157], [84, -165], [108, -174], [136, -162], [158, -136], [182, -122]]) },
  { name: "s1", depth: 0.3, rise: 7, hole: opening(-22, -54, 174, 130, 3.1), wide: sweep([[-165, -23], [-110, -19], [-55, -25], [-12, -27], [8, -52], [9, -88], [6, -118], [20, -152], [44, -175], [74, -180], [104, -191], [138, -184], [164, -164], [190, -160]]) },
] as const;
const FRONT = { name: "s0", depth: 0, rise: 10, hole: opening(-4, -40, 214, 163, 4.4), wide: sweep([[-170, -31], [-125, -35], [-75, -30], [-30, -36], [-5, -54], [-3, -86], [-9, -120], [2, -156], [24, -186], [56, -197], [92, -203], [128, -205], [162, -193], [192, -194]]) } as const;

/** The top edge of a sheet of water. */
function swell(y: number, height: number, turn: number) {
  const step = 24;
  let d = `M${-SIDE} ${DOWN}V${y}`;
  for (let x = -SIDE; x < SIDE; x += step) {
    const lift = height * (0.55 + 0.45 * Math.sin(x * 0.021 + turn));
    d += `q${step / 2} ${-lift.toFixed(1)} ${step} 0`;
  }
  return `${d}V${DOWN}Z`;
}
const WATER = { w0: swell(0, 0.8, 0), w1: swell(24, 3, 1.4), w2: swell(56, 5, 3) } as const;

type Slit = readonly [x: number, y: number, half: number];
const slits = (all: readonly Slit[]) =>
  all.map(([x, y, w]) => `M${x - w} ${y}q${w} ${-(1.6 + w * 0.09)} ${w * 2} 0q${-w} ${1.6 + w * 0.09} ${-w * 2} 0z`).join("");
/** Slits cut in the far water under the sun, and two sets in the near water that take turns to shine. */
const FAR_LIGHT = slits([[-178, 6, 12], [-86, 5, 20], [-70, 10, 26], [-172, 14, 16], [-104, 17, 13], [178, 10, 14]]);
const NEAR_LIGHT = [
  slits([[-96, 46, 22], [-56, 51, 18], [-78, 61, 34], [-34, 66.5, 12], [30, 60.5, 12]]),
  slits([[-66, 47.5, 11], [-104, 52, 16], [-38, 62, 14], [-90, 67.5, 22], [24, 65, 15], [38, 69, 7]]),
];

type PlaneProps = {
  name: string;
  /** How far the plane slides when the guest tilts or points: the nearer, the farther. */
  depth?: number;
  /** "xMax" stands at the right edge of the view; "fill" stretches to the view, for sheets with no true shape. */
  align?: "xMid" | "xMax" | "fill";
  children: (ids: { grain: string; traced: string }) => ReactNode;
};

/** One standing sheet of the theatre. */
function Plane({ name, depth, align = "xMid", children }: PlaneProps) {
  const id = useId();
  return (
    <div className={`bd-plane bd-plane-${name}`} data-depth={depth}>
      <svg viewBox={VIEW} preserveAspectRatio={align === "fill" ? "none" : `${align}YMax meet`} aria-hidden="true">
        <defs>
          {[1, 10].map((k) => (
            <pattern key={k} id={`${id}${k}`} width={96 * k} height={96 * k} patternUnits="userSpaceOnUse">
              <image href={paper} width={96 * k} height={96 * k} opacity={0.62} />
            </pattern>
          ))}
        </defs>
        {children({ grain: `url(#${id}1)`, traced: `url(#${id}10)` })}
      </svg>
    </div>
  );
}

/** Casts what stands in it onto the sheet behind: a tight shadow at the edge and a wide soft one. `up` is for water, which lies flat and shades what stands behind it. */
function Raised({ rise, up = false, box, children }: { rise: number; up?: boolean; box: readonly [number, number, number, number]; children: ReactNode }) {
  const id = useId();
  const [x, y, width, height] = box;
  return (
    <g filter={`url(#${id})`}>
      <filter id={id} filterUnits="userSpaceOnUse" x={x} y={y} width={width} height={height} colorInterpolationFilters="sRGB">
        <feDropShadow className="bd-shade" dx={rise * 0.22} dy={rise * 0.3} stdDeviation={rise * 0.14} floodOpacity={0.5} />
        <feDropShadow className="bd-shade" dx={rise * 0.9} dy={rise * (up ? -0.7 : 1.15)} stdDeviation={rise * 0.75} floodOpacity={0.42} />
      </filter>
      {children}
    </g>
  );
}

/** One piece of card: its far edge in shade, its near edge catching the light, then the face. */
function Piece({ d, fill, edge = 0.7, grain }: { d: string; fill: string; edge?: number; grain?: string }) {
  const id = useId();
  return (
    <>
      <defs>
        <path id={id} d={d} fillRule="evenodd" />
      </defs>
      <use href={`#${id}`} className="bd-edge-dark" transform={`translate(${edge} ${edge * 1.2})`} />
      <use href={`#${id}`} style={{ fill: `color-mix(in oklab, ${fill} 66%, #fff)` }} transform={`translate(${-edge * 0.8} ${-edge})`} />
      <use href={`#${id}`} style={{ fill }} />
      {grain ? <use href={`#${id}`} fill={grain} /> : null}
    </>
  );
}

function SkySheet({ name, depth, rise, hole, wide }: { name: string; depth: number; rise: number; hole: string; wide: string }) {
  return (
    <Plane name={name} depth={depth || undefined} align="fill">
      {({ grain }) =>
        [hole, wide].map((cut) => (
          <g key={cut} className={cut === wide ? "bd-cut-wide" : "bd-cut-tall"}>
            <Raised rise={rise} box={[-300, -270, 600, 330]}>
              <path d={`M-300 -270H300V60H-300Z${cut}`} fillRule="evenodd" style={{ fill: `var(--${name})` }} />
            </Raised>
            <Piece d={`M${-SIDE} ${-UP}H${SIDE}V60H${-SIDE}Z${cut}`} fill={`var(--${name})`} grain={grain} edge={0.6} />
          </g>
        ))
      }
    </Plane>
  );
}

/** Light through the slits. The paper's cut edge shades the top of each one. */
function Light({ d }: { d: string }) {
  return (
    <>
      <path d={d} className="bd-slit-edge" />
      <path d={d} className="bd-slit" transform="translate(0.5 0.8)" />
    </>
  );
}

/** Each sheet of water dims the one behind it where they meet. */
function WaterSheet({ name, depth, light }: { name: keyof typeof WATER; depth: number; light?: string }) {
  return (
    <Plane name={name} depth={depth}>
      {({ grain }) => (
        <>
          <Raised rise={3} up box={[-SIDE, -20, SIDE * 2, 110]}>
            <path d={WATER[name]} style={{ fill: `var(--${name})` }} />
          </Raised>
          <Piece d={WATER[name]} fill={`var(--${name})`} grain={grain} edge={0.7} />
          {light ? <Light d={light} /> : null}
        </>
      )}
    </Plane>
  );
}

const flat = (d: string, fill: string) => <path d={d} style={{ fill }} />;

function City({ detail }: { detail: boolean }) {
  return (
    <Plane name="city" depth={0.4}>
      {() => (
        <Raised rise={4} box={[-330, -190, 660, 215]}>
          <g transform="scale(0.1)">
            <Piece d={CUT.city} fill="var(--city)" edge={5} />
            {detail ? flat(CUT.cityDark, "var(--city-dark)") : null}
          </g>
          <g transform="translate(-138 0) scale(0.1)">
            <Piece d={CUT.tower} fill="var(--tower)" edge={5} />
            {flat(CUT.towerBud, "var(--bud)")}
          </g>
        </Raised>
      )}
    </Plane>
  );
}

function Trees({ detail }: { detail: boolean }) {
  return (
    <Plane name="trees" depth={0.55}>
      {({ traced }) => (
        <Raised rise={5} box={[-SIDE, -140, SIDE * 2, 160]}>
          {/* The far bank carries on past the photograph, turned about at each end. */}
          <g transform="translate(-573 0) scale(-0.1 0.1)">{flat(CUT.trees, "var(--trees)")}</g>
          <g transform="translate(573 0) scale(-0.1 0.1)">{flat(CUT.trees, "var(--trees)")}</g>
          <g transform="scale(0.1)">
            <Piece d={CUT.trees} fill="var(--trees)" edge={6} grain={traced} />
            {detail ? flat(CUT.treesLight, "var(--trees-light)") : null}
          </g>
          {/* On a wide card the bank to the left is in plain sight: it is finished like the middle and laps over the join. */}
          <g className="bd-cut-wide" transform="translate(-571.5 0) scale(-0.1 0.1)">
            {flat(CUT.trees, "var(--trees)")}
            <path d={CUT.trees} fill={traced} />
            {detail ? flat(CUT.treesLight, "var(--trees-light)") : null}
          </g>
        </Raised>
      )}
    </Plane>
  );
}

/** The small pavilion's lit bays, between its bars. */
const BAYS = [-170, -148, -126, -104, -20, 2, 24, 84, 106, 128, 150, 172, 194].map((x) => `M${x} -262h13v96h-13z`).join("");

function SmallPavilion() {
  return (
    <Plane name="small" depth={0.8}>
      {() => (
        <Raised rise={4} box={[-190, -60, 130, 100]}>
          <g transform="translate(-128 17) scale(0.108)">
            {flat(CUT.smStilts, "var(--timber-dark)")}
            {flat(CUT.smBody, "var(--timber)")}
            <path d={BAYS} className="bd-window" />
            <Piece d={CUT.smWall} fill="var(--wall)" edge={3} />
            <Piece d={CUT.smDeck} fill="var(--deck)" edge={3} />
            {flat(CUT.smEave, "var(--ridge)")}
            <Piece d={CUT.smRoofL} fill="var(--roof)" edge={3} />
            {flat(CUT.smRoofR, "var(--roof-dark)")}
            {flat(CUT.smTiles, "var(--roof-light)")}
            {flat(CUT.smFinial, "var(--timber)")}
          </g>
        </Raised>
      )}
    </Plane>
  );
}

/** Seema Malaka's hall from the causeway: terrace, timber hall, then the wide tiled roof out in front of both. */
function Pavilion() {
  return (
    <Plane name="hall" depth={1}>
      {({ traced }) => (
        <g transform="translate(30 30) scale(0.108)">
          <Raised rise={60} box={[-1500, -1300, 3000, 1600]}>
            {flat(CUT.float, "var(--timber-dark)")}
            {flat(CUT.floor, "var(--floor)")}
            {flat(CUT.body, "var(--timber)")}
            <path d={CUT.door} className="bd-window" />
            <path d={CUT.slots} className="bd-window" />
            {flat(CUT.posts, "var(--timber-light)")}
            {flat(CUT.jambs, "var(--timber)")}
          </Raised>
          <Raised rise={26} box={[-1500, -700, 3000, 1000]}>
            <Piece d={CUT.parapet} fill="var(--wall)" edge={5} grain={traced} />
            <Piece d={CUT.wall} fill="var(--wall)" edge={5} grain={traced} />
            {flat(CUT.wallShade, "var(--wall-dark)")}
            {flat(CUT.cope, "var(--wall-light)")}
          </Raised>
          <Raised rise={22} box={[-1500, -700, 3000, 1000]}>
            {flat(CUT.steps, "var(--timber-light)")}
            {flat(CUT.treads, "var(--wall-dark)")}
            {flat(CUT.stones, "var(--wall-light)")}
            <Piece d={CUT.jetty} fill="var(--deck)" edge={5} grain={traced} />
            {flat(CUT.boards, "var(--deck-dark)")}
            {flat(CUT.jettyEdge, "var(--timber-dark)")}
            {flat(CUT.rails, "var(--wall)")}
            <Piece d={CUT.pier} fill="var(--wall-dark)" edge={5} />
            {flat(CUT.pierFace, "var(--wall-light)")}
            <Piece d={CUT.lions} fill="var(--wall-light)" edge={5} />
          </Raised>
          <Raised rise={52} box={[-1500, -1500, 3000, 1500]}>
            <Piece d={CUT.roof} fill="var(--roof)" edge={8} grain={traced} />
            {flat(CUT.roofLight, "var(--roof-light)")}
            {flat(CUT.ridge, "var(--ridge)")}
          </Raised>
        </g>
      )}
    </Plane>
  );
}

function NearPalm() {
  return (
    <Plane name="palm" depth={2} align="xMax">
      {() => (
        <Raised rise={12} box={[40, -230, 260, 400]}>
          <g transform="translate(212 -22) scale(-0.047 0.047)">
            <Piece d={CUT.palm} fill="var(--near-back)" edge={9} />
          </g>
          <g transform="translate(184 -66) scale(-0.064 0.064)">
            <Piece d={CUT.palm} fill="var(--near)" edge={9} />
          </g>
        </Raised>
      )}
    </Plane>
  );
}

/** Everything in the theatre except the lamps. `detail` is for the card; a poster leaves out what is too small to see. */
export function Lake({ detail = true, children }: { detail?: boolean; children?: ReactNode }) {
  return (
    <>
      <Plane name="s4" align="fill">
        {({ grain }) => (
          <>
            <rect x={-300} y={-270} width={600} height={300} style={{ fill: "var(--s4)" }} />
            <rect x={-300} y={-270} width={600} height={300} fill={grain} />
          </>
        )}
      </Plane>
      <Plane name="sun" depth={0.06}>
        {({ grain }) => (
          <Raised rise={5} box={[-130, -180, 170, 200]}>
            <Piece d="M-86 -84a38 38 0 1 0 76 0a38 38 0 1 0 -76 0z" fill="var(--sun)" grain={grain} edge={0.6} />
          </Raised>
        )}
      </Plane>
      {SKY.map((s) => (
        <SkySheet key={s.name} {...s} />
      ))}
      <City detail={detail} />
      <Trees detail={detail} />
      <SkySheet {...FRONT} />
      <WaterSheet name="w0" depth={0.65} light={FAR_LIGHT} />
      <SmallPavilion />
      <WaterSheet name="w1" depth={0.9} />
      <Pavilion />
      <WaterSheet name="w2" depth={1.2} />
      {NEAR_LIGHT.map((d, i) => (
        <Plane key={i} name={`light${i}`} depth={1.2}>
          {() => <Light d={d} />}
        </Plane>
      ))}
      {children}
      <NearPalm />
    </>
  );
}

/** A folded paper lotus with a wick in it, like the ones set out on the lake at Vesak. */
export function Lamp() {
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <path d="M7 34q17 -4 34 0q-17 5 -34 0z" className="bd-lamp-water" />
      <path d="M24 31L9 13L19 15L24 8L29 15L39 13Z" className="bd-lamp-back" />
      <path d="M24 6c-4 5 -4 9 0 12c4 -3 4 -7 0 -12z" className="bd-lamp-flame" />
      <path d="M24 32L3 21L14 20ZM24 32L45 21L34 20Z" className="bd-lamp-side" />
      <path d="M24 32L14 20L14 32ZM24 32L34 20L34 32Z" className="bd-lamp-shade" />
      <path d="M24 33L15 25L24 16Z" className="bd-lamp-lit" />
      <path d="M24 33L33 25L24 16Z" className="bd-lamp-side" />
      <path d="M10 31L24 34L38 31L32 36H16Z" className="bd-lamp-base" />
    </svg>
  );
}
