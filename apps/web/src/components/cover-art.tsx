import type { Card, PresetId } from "@invite-me/api/invites/card";
import { Fragment, type ReactNode, useId } from "react";

import beiraPaper from "@/presets/beira-dusk/paper.webp";
import bloomGarden from "@/presets/bloom/layers/bloom_garden.webp";
import bloomGroup from "@/presets/bloom/layers/bloom_group.webp";
import { BloomFront } from "@/presets/bloom/thumb";
import bow from "@/presets/bow/art/bow.webp";
import blockCoral from "@/presets/ceylon-block-print/ink/block-coral.webp";
import blockCrimson from "@/presets/ceylon-block-print/ink/block-crimson.webp";
import cloth from "@/presets/ceylon-block-print/ink/cloth.webp";
import hansaFill from "@/presets/ceylon-block-print/ink/hansa-fill.webp";
import hansa from "@/presets/ceylon-block-print/ink/hansa-line.webp";
import panel from "@/presets/ceylon-block-print/ink/panel.webp";
import fieldCouple from "@/presets/field/layers/couple.webp";
import fieldGrass from "@/presets/field/layers/field_fg.webp";
import { FieldFront } from "@/presets/field/thumb";
import fieldTree from "@/presets/field/layers/field_tree.webp";
import handaLagoon from "@/presets/handa/layers/handa_bg.webp";
import handaCouple from "@/presets/handa/layers/handa_couple.webp";
import { HandaFront } from "@/presets/handa/thumb";
import jambuLeaf from "@/presets/jambu/art/leaf.webp";
import jambuOne from "@/presets/jambu/art/one.webp";
import jambuPair from "@/presets/jambu/art/pair.webp";
import kite from "@/presets/kite/layers/kite.webp";
import { KiteFront } from "@/presets/kite/thumb";
import kiteCouple from "@/presets/kite/layers/kite_couple.webp";
import kiteGrass from "@/presets/kite/layers/kite_fg.webp";
import car from "@/presets/little-racer/art/car.webp";
import { Flower, PaperFilter } from "@/presets/mal-uyana/scene";
import araliya from "@/presets/mayura-raathri/art/araliya.webp";
import peacock from "@/presets/mayura-raathri/art/body.webp";
import tail from "@/presets/mayura-raathri/art/tail.webp";
import butterfly from "@/presets/nelum/art/butterfly.webp";
import lotusLeaves from "@/presets/nelum/art/leaves.webp";
import lotus from "@/presets/nelum/art/lotus.webp";
import { type ArchShape, Doorway } from "@/presets/palace-doors/doorway";
import poppyFan from "@/presets/poppy-press/art/fan.webp";
import poppyOpen from "@/presets/poppy-press/art/open.webp";
import poppyPaper from "@/presets/poppy-press/art/paper.webp";
import poppySide from "@/presets/poppy-press/art/side.webp";
import arch from "@/presets/ran-poruwa/art/arch.webp";
import ranLamp from "@/presets/ran-poruwa/art/lamp.webp";
import swan from "@/presets/ran-poruwa/art/swan.webp";
import faces from "@/presets/sanni-tiles/glaze/faces.webp";
import tilesClay from "@/presets/sanni-tiles/glaze/tiles-clay.webp";
import tilesTeal from "@/presets/sanni-tiles/glaze/tiles-teal.webp";
import { Headpiece, Necklaces, Padakkam } from "@/presets/traditional-golden-caller/jewellery";

/*
 * The front page of every design: shut, and made of the design's own things. It is a stack of drawings, all on one
 * 390 x 780 sheet that runs on past its edges. The one on top, the clasp, is a thing the card has
 * too, and goes to its place there while the others open, each design in its own way (guest-cover.css, by design).
 */

/** What a thing on the front becomes: the largest `on` of the card, or the outermost on one `side`. `from` is where it is on the drawing. */
export type Landing = { on: string; side?: "left" | "right"; from: { x: number; y: number; w: number; h: number } };

type Cover = {
  /** The drawings, from the back to the front. */
  layers: readonly ReactNode[];
  /** One drawing cut into this many pieces, where the pieces are parts of one sheet. */
  cut?: number;
  clasp?: ReactNode;
  /** The card has a closed front of its own, which comes open by itself: only the "Open" button is laid over it. The drawings here are then for the host's other openings. */
  front?: (props: { card: Card }) => ReactNode;
  /** The same thing on the card itself: the clasp goes there as the rest opens. */
  lands?: Landing;
  /** Other things that the front and the card share, each going to its own place. */
  more?: readonly { art: ReactNode; lands: Landing }[];
  /** What the card is made of, when it slides up in front of the closed front, which stays as it is. */
  rises?: string;
  /** Which drawing the letters are written on; or the first two, which part between them; or the clasp. */
  printed: number | "halves" | "clasp";
  /** The colour of the "Open" button. */
  button: string;
  font: string;
  /** The small line and the letters: height, size, colour. */
  words: readonly [y: number, ink: string];
  letters: readonly [y: number, size: number, ink: string];
  /** It stands on the ground, so on a tall screen it keeps to the bottom. */
  foot?: true;
};

const FAR = { x: -3000, y: -3000, width: 6390, height: 6780 };
const Sheet = ({ fill }: { fill: string }) => <rect {...FAR} fill={fill} />;
/** An edge of round lobes, full outside and sharp where they meet. */
function lobed(cx: number, cy: number, r: number, lobes: number, depth: number, turn = 0) {
  const steps = lobes * 24;
  return `M${Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const at = r * (1 + depth * (2 * Math.abs(Math.cos((a * lobes + turn) / 2)) - 1));
    return `${(cx + Math.cos(a) * at).toFixed(1)} ${(cy + Math.sin(a) * at).toFixed(1)}`;
  }).join("L")}Z`;
}
/** Evenly spaced places from one side of the widest screen to the other. */
const across = (step: number, from = -1600, to = 2000) => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step);
const MIRROR = "translate(390) scale(-1 1)";

type Box = { x: number; y: number; w: number; h: number; turn?: number; flip?: boolean };
function Pic({ src, x, y, w, h, turn = 0, flip = false }: Box & { src: string }) {
  return <image href={src} width={w} height={h} transform={`translate(${flip ? x + w : x} ${y}) ${flip ? "scale(-1 1)" : ""} rotate(${turn} ${w / 2} ${h / 2})`} />;
}
/** A tall picture carried on to both sides in mirror image, so a wide screen shows no end. */
const Scenery = ({ src, y }: { src: string; y: number }) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => <Pic key={i} src={src} x={i * 390} y={y} w={390.5} h={844.5} flip={i % 2 !== 0} />);
/** A picture used as a stencil for one colour. `every` repeats it across. */
function Ink({ src, x, y, w, h, fill, every }: Box & { src: string; fill: string; every?: number }) {
  const id = useId();
  const area = every ? { x: -1560, y, width: 3510, height: h } : { x, y, width: w, height: h };
  return (
    <>
      <mask id={id} style={{ maskType: "alpha" }} maskUnits="userSpaceOnUse" {...area}>
        {(every ? across(every, -1560, 1950) : [x]).map((left) => (
          <image key={left} href={src} x={left} y={y} width={w} height={h} preserveAspectRatio="none" />
        ))}
      </mask>
      <rect {...area} fill={fill} mask={`url(#${id})`} />
    </>
  );
}
/** A picture repeated over the whole sheet, laid into the colour under it. */
function Weave({ src, size, opacity, blend }: { src: string; size: number; opacity: number; blend: "multiply" | "hard-light" }) {
  const id = useId();
  return (
    <>
      <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
        <image href={src} width={size} height={size} />
      </pattern>
      <rect {...FAR} fill={`url(#${id})`} opacity={opacity} style={{ mixBlendMode: blend }} />
    </>
  );
}
/** Heavy cloth hanging in folds: light on the round of each, dark between two. */
function Folds({ every, strength = 1 }: { every: number; strength?: number }) {
  const id = useId();
  return (
    <>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} x2={every} spreadMethod="repeat">
        <stop offset="0" stopColor="#000" stopOpacity={0.5 * strength} />
        <stop offset="0.28" stopColor="#000" stopOpacity={0.05} />
        <stop offset="0.45" stopColor="#ffd9b8" stopOpacity={0.2 * strength} />
        <stop offset="0.62" stopColor="#000" stopOpacity={0.04} />
        <stop offset="1" stopColor="#000" stopOpacity={0.5 * strength} />
      </linearGradient>
      <rect {...FAR} fill={`url(#${id})`} />
    </>
  );
}
const Stars = () => across(23, -900, 1300).map((x, i) => <circle key={x} cx={x} cy={(i * 211) % 520} r={0.6 + (i % 4) * 0.35} fill="#f7f0df" opacity={0.35 + (i % 5) * 0.13} />);

/** One of a design's colour sets, by the look the host chose. */
const by = <T,>(look: Card["look"], key: string, sets: Record<string, T>, first: string): T => sets[look[key] ?? first] ?? sets[first]!;

/* ---- Mal Uyana: the front of a garden house, in pressed paper of one colour ---- */

const DOORWAY = "M88 700V372A107 107 0 0 1 302 372V700Z";
/** White stone before a green wall. */
const SAGE = { wall: "#5a7550", light: "#f6efdc", mid: "#e6dabd", dark: "#a8946a", deep: "#33472d" };
const PAINT = { light: "#7c9868", mid: "#5f7d50", dark: "#2f4629" };
/** A bar of moulding: light on its top edge, dark under it. */
const Moulding = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <>
    <rect x={x + 1} y={y + 3} width={w} height={h} fill={SAGE.deep} opacity={0.4} />
    <rect x={x} y={y} width={w} height={h} fill={SAGE.light} />
    <path d={`M${x} ${y + h * 0.62}h${w}`} stroke={SAGE.dark} strokeWidth={0.9} />
  </>
);
const POSY = [[0, 0, 1.5], [15, -9, 1.15], [-14, -7, 1.2], [6, -20, 1], [-7, 11, 1], [20, 7, 0.95], [-22, 7, 0.9], [-4, -30, 0.8]] as const;
/** A few flowers and leaves together. */
const Posy = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`} stroke="#fffdf6" strokeWidth={0.7}>
    {[-100, -60, -20, 25, 70, 115, 160, 205].map((turn, i) => <path key={turn} d="M0 0C-9-9-9-28 0-40C9-28 9-9 0 0Z" transform={`rotate(${turn})`} fill={i % 2 ? "#7f9669" : "#93a97c"} />)}
    {POSY.map(([dx, dy, s], i) => <Flower key={dx} x={dx} y={dy} size={s} fill={["#fffaf0", "#f0bfb0", "#fbe3d6"][i % 3]!} />)}
  </g>
);
function GardenDoor({ flip }: { flip?: boolean }) {
  // Turned round inside the filter: lighting does not survive a mirror.
  return (
    <g filter="url(#mal-paper)">
      <g transform={flip ? MIRROR : undefined}>
        <clipPath id="gc-door"><path d="M88 700V372A107 107 0 0 1 194.500 265V700Z" /></clipPath>
        <g clipPath="url(#gc-door)">
          <rect x={80} y={250} width={120} height={460} fill={PAINT.mid} />
          {/* Panes, with the light of the garden behind them. */}
          <path d="M103 512V372A92 92 0 0 1 184 281V512Z" fill="#fbf3df" stroke={PAINT.dark} strokeWidth={2} />
          <path d="M143 512V288M103 372H184M103 442H184" stroke={PAINT.light} strokeWidth={7} />
          <path d="M143 512V288M103 372H184M103 442H184" stroke={PAINT.dark} strokeWidth={0.8} />
          <path d="M123 505C108 485 112 462 126 462C137 462 136 477 127 476M163 505C178 485 174 462 160 462C149 462 150 477 159 476M123 435C108 418 112 392 126 392C137 392 136 407 127 406M163 435C178 418 174 392 160 392C149 392 150 407 159 406" fill="none" stroke={PAINT.dark} strokeWidth={3} strokeLinecap="round" />
          {/* Raised panels below. */}
          {[[528, 40], [584, 98]].map(([y, h]) => (
            <g key={y}>
              <rect x={103} y={y} width={81} height={h} fill={PAINT.light} stroke={PAINT.dark} strokeWidth={1.6} />
              <rect x={111} y={y! + 8} width={65} height={h! - 16} fill={PAINT.mid} stroke={PAINT.dark} strokeWidth={1} />
            </g>
          ))}
          <path d="M191 262V700" stroke={PAINT.light} strokeWidth={6} />
          <path d="M194.500 262V700" stroke={PAINT.dark} strokeWidth={1.2} />
        </g>
        <path d="M183 520v30" stroke="#c79a4a" strokeWidth={5} strokeLinecap="round" />
        <circle cx={183} cy={515} r={5} fill="#e2bd6a" />
      </g>
    </g>
  );
}
function GardenHouse() {
  const id = useId();
  return (
    <>
      <pattern id={id} width={96} height={52} patternUnits="userSpaceOnUse">
        <rect width={96} height={52} fill={SAGE.wall} />
        <path d="M0 .7H96M0 26.700H96M24 0V26M72 26V52" stroke={SAGE.dark} strokeWidth={1} opacity={0.55} />
        <path d="M0 2.200H96M0 28.200H96" stroke="#86a077" strokeWidth={1} opacity={0.6} />
      </pattern>
      <path d={`M-3000-3000H3390V3780H-3000Z${DOORWAY}`} fillRule="evenodd" fill={`url(#${id})`} />
      {across(300, -1445, -100).flatMap((x) => [x, 240 - x]).map((x) => (
        <g key={x}>
          <Moulding x={x} y={250} w={150} h={12} />
          <rect x={x + 10} y={268} width={130} height={330} fill={SAGE.mid} stroke={SAGE.dark} strokeWidth={2} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <path key={i} d={`M${x + 10} ${300 + i * 34}l130-32M${x + 10} ${268 + i * 34}l130 32`} stroke={SAGE.light} strokeWidth={4} />)}
          <Posy x={x + 40} y={560} size={1.3} /><Posy x={x + 108} y={520} size={1} />
        </g>
      ))}
      <g className="cover-raised"><g filter="url(#mal-paper)">
        {/* The gable, and under it the beam the letters are cut into. */}
        <path d="M14 142L195 40L376 142Z" fill={SAGE.light} stroke={SAGE.dark} strokeWidth={1.4} />
        <path d="M52 132L195 54L338 132Z" fill={SAGE.mid} stroke={SAGE.dark} strokeWidth={1.4} />
        <Moulding x={8} y={140} w={374} h={14} />
        <rect x={22} y={154} width={346} height={82} fill={SAGE.light} stroke={SAGE.dark} strokeWidth={1} />
        <rect x={74} y={161} width={242} height={68} fill="#fbf6e6" stroke={SAGE.dark} strokeWidth={1.6} />
        <Moulding x={14} y={234} w={362} h={11} />
        {[34, 316].map((x) => (
          <g key={x}>
            <rect x={x} y={258} width={40} height={400} fill={SAGE.light} stroke={SAGE.dark} strokeWidth={1} />
            {[6, 13, 20, 27, 34].map((dx) => <path key={dx} d={`M${x + dx} 266V650`} stroke={SAGE.dark} strokeWidth={2.2} strokeLinecap="round" opacity={0.75} />)}
            <Moulding x={x - 6} y={245} w={52} h={9} /><Moulding x={x - 3} y={254} w={46} h={6} />
            <Moulding x={x - 3} y={650} w={46} h={8} /><Moulding x={x - 7} y={658} w={54} h={42} />
          </g>
        ))}
        {[[20, SAGE.light], [11, SAGE.mid], [4, SAGE.light]].map(([w, stroke]) => <path key={w} d={DOORWAY} fill="none" stroke={String(stroke)} strokeWidth={w} />)}
        <path d={DOORWAY} fill="none" stroke={SAGE.dark} strokeWidth={1} />
        <path d="M181 238H209L204 276H186Z" fill={SAGE.light} stroke={SAGE.dark} strokeWidth={1.2} />
        {[[60, 700, 270], [38, 724, 314], [12, 750, 366]].map(([x, y, w]) => (
          <g key={x}><rect x={x} y={y} width={w} height={90} fill={SAGE.mid} /><Moulding x={x!} y={y!} w={w!} h={9} /></g>
        ))}
      </g></g>
      <g className="cover-raised"><g filter="url(#mal-paper)">
        <Posy x={195} y={104} size={0.8} />
        <Posy x={34} y={690} size={1.5} /><Posy x={8} y={630} size={1.15} /><Posy x={70} y={724} size={1.05} /><Posy x={20} y={566} size={0.75} />
        <Posy x={356} y={690} size={1.5} /><Posy x={382} y={630} size={1.15} /><Posy x={320} y={724} size={1.05} /><Posy x={370} y={566} size={0.75} />
        <Posy x={12} y={158} size={0.95} /><Posy x={378} y={158} size={0.95} />
      </g></g>
    </>
  );
}

/* ---- Golden Caller: the bride herself, in what the card is dressed in ---- */

function Bride({ silk }: { silk: string }) {
  return (
    <>
      <radialGradient id="gc-room" gradientUnits="userSpaceOnUse" cx={195} cy={270} r={520}><stop offset="0" stopColor={`color-mix(in oklab, ${silk} 74%, #e7a56a)`} /><stop offset="0.55" stopColor={silk} /><stop offset="1" stopColor={`color-mix(in oklab, ${silk} 55%, black)`} /></radialGradient>
      <linearGradient id="gc-skin" x1="0" x2="1" y1="0" y2="0.5"><stop offset="0" stopColor="#dca27a" /><stop offset="0.6" stopColor="#c98a62" /><stop offset="1" stopColor="#a96c49" /></linearGradient>
      <linearGradient id="gc-osariya" x2="0.3" y2="1"><stop offset="0" stopColor="#fffdf7" /><stop offset="1" stopColor="#e9dcc4" /></linearGradient>
      <rect {...FAR} fill="url(#gc-room)" />
      {across(65).flatMap((x, i) => [40, 170, 300, 430, 560].map((y) => <path key={`${x}${y}`} d="M0-11C5-6 5-2 0 2C-5-2-5-6 0-11ZM-2 3C-9 4-11-1-10-5C-5-5-2-2-2 3ZM2 3C9 4 11-1 10-5C5-5 2-2 2 3ZM-1 4H1V11H-1Z" transform={`translate(${x + 32} ${y + (i % 2) * 65})`} fill="#e3ba62" opacity={0.32} />))}
      {/* Hair gathered low, with araliya round it. */}
      <ellipse cx={195} cy={300} rx={98} ry={70} fill="var(--hair)" className="cover-raised" />
      {[[104, 268, 46, -20], [92, 300, 52, 10], [100, 334, 48, 40], [240, 268, 46, 20], [250, 300, 52, -10], [244, 334, 48, -40]].map(([x, y, w, turn]) => (
        <g key={`${x}${y}`} transform={`translate(${x! + w! / 2} ${y}) rotate(${turn}) scale(${w! / 46})`} className="cover-raised">
          {[0, 72, 144, 216, 288].map((t) => <path key={t} d="M0 2C-12-3-13-18-3-22C8-21 9-7 0 2Z" transform={`rotate(${t})`} fill="#fffdf6" stroke="#eadfc6" strokeWidth={0.6} />)}
          <circle r={5} fill="#f3c04a" />
        </g>
      ))}
      <path d="M160 316C162 356 158 384 128 402L195 470L262 402C232 384 228 356 230 316Z" fill="url(#gc-skin)" />
      <path d="M162 330C176 356 214 356 228 330L229 348C212 374 178 374 161 348Z" fill="#7a452c" opacity={0.4} />
      {/* The white osariya: puffed sleeves, a frill at the neck, the fall over her left shoulder. */}
      <g className="cover-raised">
        <path d="M132 398C92 404 50 420 34 470C22 512 20 600 26 800H364C370 600 368 512 356 470C340 420 298 404 258 398C246 450 224 476 195 476C166 476 144 450 132 398Z" fill="url(#gc-osariya)" />
        <path d="M34 470C10 486 0 540 6 602C24 620 62 618 78 600C74 548 78 498 96 440C70 440 46 450 34 470ZM356 470C380 486 390 540 384 602C366 620 328 618 312 600C316 548 312 498 294 440C320 440 344 450 356 470Z" fill="#fffdf7" stroke="#dccdb0" strokeWidth={1.4} />
        <path d="M20 520C26 550 26 580 22 606M42 480C44 530 44 570 42 612M62 456C62 520 60 570 62 608M370 520C364 550 364 580 368 606M348 480C346 530 346 570 348 612M328 456C328 520 330 570 328 608" fill="none" stroke="#cbb994" strokeWidth={1.6} />
        <path d="M4 598C28 616 60 614 80 596M386 598C362 616 330 614 310 596" fill="none" stroke="#d8a94a" strokeWidth={6} />
        <path d="M262 400C286 470 268 600 226 800H330C352 640 344 470 300 410Z" fill="#fffaf0" stroke="#dccdb0" strokeWidth={1.4} />
        <path d="M262 400C286 470 268 600 226 800" fill="none" stroke="#d8a94a" strokeWidth={7} />
        <path d="M274 412C300 490 288 620 252 800M288 416C318 500 308 640 280 800M300 424C332 520 326 660 306 800" fill="none" stroke="#cbb994" strokeWidth={1.3} />
      </g>
      {/* Her face, eyes lowered. */}
      <g>
        <ellipse cx={128} cy={266} rx={9} ry={17} fill="#b87a54" /><ellipse cx={262} cy={266} rx={9} ry={17} fill="#a96c49" />
        <path d="M128 228C126 168 264 168 262 228C264 286 244 344 195 350C146 344 126 286 128 228Z" fill="url(#gc-skin)" />
        <path d="M121 262C106 176 132 118 195 118C258 118 284 176 269 262C267 226 250 196 195 178C140 196 123 226 121 262Z" fill="var(--hair)" />
        <path d="M195 119V180" stroke="#c98a62" strokeWidth={2} />
        <path d="M134 214C142 178 164 146 190 128M150 200C158 172 172 150 191 136M256 214C248 178 226 146 200 128M240 200C232 172 218 150 199 136" fill="none" stroke="#fff" strokeOpacity={0.16} strokeWidth={1.6} />
        <path d="M146 284C156 312 172 320 176 300C172 284 156 276 146 284ZM244 284C234 312 218 320 214 300C218 284 234 276 244 284Z" fill="#d9705a" opacity={0.18} />
        <path d="M144 242C154 232 170 231 182 239M208 239C220 231 236 232 246 242" fill="none" stroke="#2a1710" strokeWidth={4} strokeLinecap="round" />
        <path d="M147 262C156 250 174 250 181 264C172 272 156 272 147 262ZM209 264C216 250 234 250 243 262C234 272 218 272 209 264Z" fill="#b27350" />
        <path d="M146 262C155 275 173 275 182 264M208 264C217 275 235 275 244 262" fill="none" stroke="#1c0f0a" strokeWidth={3.2} strokeLinecap="round" />
        <path d="M150 268l-5 5M157 271l-3 6M165 273l-1 6M173 271l2 6M240 268l5 5M233 271l3 6M225 273l1 6M217 271l-2 6" stroke="#1c0f0a" strokeWidth={1.5} strokeLinecap="round" />
        <path d="M191 256C190 276 186 288 184 294C188 302 202 302 206 294" fill="none" stroke="#8d5638" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M170 314C181 309 190 309 195 312C200 309 209 309 220 314C209 332 181 332 170 314Z" fill="#b3232f" />
        <path d="M168 312C182 320 208 320 222 312" fill="none" stroke="#6d1019" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M185 325C192 328 199 328 206 324" stroke="#e98a85" strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.7} />
      </g>
      {[128, 262].map((x) => (
        <g key={x} className="cover-raised">
          <circle cx={x} cy={286} r={5} fill="#e9c46a" /><path d={`M${x - 10} 306C${x - 9} 290 ${x + 9} 290 ${x + 10} 306Z`} fill="#d9aa4c" stroke="#8a5a1c" />
          {[-8, -4, 0, 4, 8].map((dx) => <circle key={dx} cx={x + dx} cy={311} r={2.2} fill="#f6dc95" />)}
        </g>
      ))}
      <clipPath id="gc-head"><ellipse cx={195} cy={236} rx={86} ry={116} /></clipPath>
      <g clipPath="url(#gc-head)"><svg x={111} y={152} width={168} height={73.2} overflow="visible"><Headpiece /></svg></g>
      <clipPath id="gc-neck"><path d="M112 380H278V640H112Z" /></clipPath>
      <g clipPath="url(#gc-neck)"><svg x={78} y={414} width={234} height={114}><Necklaces /></svg></g>
      <svg x={147} y={458} width={96} height={96}><Padakkam /></svg>
      {/* The gold hem along the foot carries the letters. */}
      <rect x={-1600} y={596} width={3600} height={400} fill={`color-mix(in oklab, ${silk} 60%, black)`} className="cover-raised" />
      <path d="M-1600 602H2000M-1600 694H2000" stroke="#e3ba62" strokeWidth={2.4} />
      <path d="M-1600 609H2000M-1600 687H2000" stroke="#f0cf86" strokeWidth={5} strokeDasharray="0.1 11" strokeLinecap="round" />
    </>
  );
}

/** One leaf of the palace doors: plain panels, and half of the plate the letters are on. */
const PalaceLeaf = () => (
  <>
    <rect x={-20} y={-900} width={215.500} height={2600} className="pw-door" />
    {[[60, 210], [510, 190], [-170, 200], [730, 190]].map(([y, h]) => (
      <g key={y} fill="none">
        <rect x={44} y={y} width={126} height={h} className="pw-edge" strokeWidth={2.4} />
        <rect x={53} y={y! + 9} width={108} height={h! - 18} className="pw-edge" strokeWidth={0.8} />
      </g>
    ))}
    <path d="M191-900V1700" className="pw-edge" strokeWidth={2.4} />
    <clipPath id="gc-half"><rect x={-20} y={-900} width={215.500} height={2600} /></clipPath>
    <g clipPath="url(#gc-half)">
      <circle cx={195} cy={390} r={104} className="pw-ground" />
      <circle cx={195} cy={390} r={104} className="pw-edge" strokeWidth={4} />
      <circle cx={195} cy={390} r={95} fill="none" stroke="#fff0bf" strokeWidth={4} strokeDasharray="0.1 14.92" strokeLinecap="round" />
    </g>
    <circle cx={172} cy={540} r={11} fill="none" stroke="#f3d58b" strokeWidth={4} />
  </>
);

/* ---- Bloom: one poppy, petal by petal ---- */

const PETAL = "M0 14C-52-6-128-86-120-160C-112-206-82-196-60-214C-34-236-14-214 4-220C30-232 52-204 78-206C112-206 126-168 118-138C108-78 48-4 0 14Z";
const PETALS = [0, 120, 240, 60, 180, 300];

/** Nelum's plant and its butterflies, on the front. */
const PLANT = {
  leaves: { x: -127, y: 262, w: 606, h: 404 },
  small: { x: -85, y: 549, w: 187, h: 187 },
  flower: { x: 15, y: 339, w: 360, h: 360 },
  near: { x: 306, y: 74, w: 60, h: 68 },
  far: { x: 30, y: 218, w: 34, h: 48 },
};

const CHEERS = import.meta.glob<string>("../presets/cheers/art/*.webp", { eager: true, import: "default", query: "?url" });

const COVERS: Record<PresetId, (look: Card["look"]) => Cover> = {
  "traditional-golden-caller": (look) => {
    const silk = by(look, "backdrop", { ivory: "#741a2a", rose: "#96404f", midnight: "#17224a", emerald: "#0f4334" }, "ivory");
    const worn = `kb-${look.backdrop ?? "ivory"} ${{ sapphire: "kb-sapphire", pearl: "kb-pearl-stones" }[look.gem ?? ""] ?? "kb-ruby"}`;
    return {
      layers: [<g key="bride" className={worn}><Bride silk={silk} /></g>],
      rises: ".ga, .stage-bar",
      printed: 0,
      button: "#741a2a",
      font: "Playfair Display",
      words: [630, "#f0cf86"],
      letters: [672, 42, "#ffe9b8"],
    };
  },
  "mal-uyana": () => ({
    layers: [
      <GardenDoor key="left" />,
      <GardenDoor key="right" flip />,
      <Fragment key="house"><svg><PaperFilter /></svg><GardenHouse /></Fragment>,
    ],
    printed: 2,
    button: "#55694a",
    font: "Pinyon Script",
    words: [180, "#5d7049"],
    letters: [218, 42, "#3f4c30"],
  }),
  // Sheets of sky, one behind the other, down to the sun. It sets behind them before they open.
  "beira-dusk": (look) => {
    const sky = by(look, "hour", {
      golden: ["#5c2418", "#843a20", "#ad5528", "#d27a35", "#eda04a", "#fbc970", "#7a2c14"],
      dusk: ["#123743", "#2f3f5c", "#6a3f66", "#a94a55", "#dc6c45", "#f6a556", "#5a1f2c"],
      moon: ["#0f1a36", "#1c2c52", "#30466f", "#4f6b93", "#7d9cba", "#c3d6de", "#142242"],
    }, "dusk") as [string, string, string, string, string, string, string];
    const holes = [186, 160, 135, 112];
    const cloud = (i: number) => lobed(195, 312, holes[i]!, 9, 0.05, 0.3 + i * 1.9);
    return {
      layers: [
        <Fragment key="back"><Sheet fill={sky[4]} /><Weave src={beiraPaper} size={84} opacity={0.4} blend="hard-light" /></Fragment>,
        <circle key="sun" cx={195} cy={312} r={86} fill={sky[5]} className="cover-raised" />,
        ...[3, 2, 1, 0].map((i) => (
          <g key={i} className="cover-raised">
            <path d={`M-3000-3000H3390V3780H-3000Z${cloud(i)}`} fillRule="evenodd" fill={sky[i]} />
            <path d={cloud(i)} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={1} />
            {i === 0 ? (
              <>
                {[[572, 76, 9, 1], [622, 104, 11, 2], [682, 140, 12, 0]].map(([y, step, height, tone]) => (
                  <path key={y} className="cover-raised" d={`M-1600 1800V${y}${across(step!).map(() => `q${step! / 2} ${-height!} ${step} 0`).join("")}V1800Z`} fill={`color-mix(in oklab, ${sky[tone!]} 70%, #1d6a74)`} stroke="#fff" strokeOpacity={0.25} />
                ))}
                {[[54, 606, 1.2], [338, 596, 1], [262, 652, 1.5], [116, 660, 1.35], [-160, 620, 1.4], [560, 630, 1.4]].map(([x, y, size]) => (
                  <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
                    <circle cy={-9} r={24} fill="#ffcf7a" opacity={0.24} />
                    <path d="M-13 0L-8 9H8L13 0L6 3L0-3L-6 3Z" fill="#fdeccb" />
                    <path d="M0-19C4-13 5-10 0-5C-5-10-4-13 0-19Z" fill="#ffc85c" />
                  </g>
                ))}
              </>
            ) : null}
          </g>
        )),
      ],
      button: sky[2],
      printed: 5,
      font: "Gloock",
      words: [50, "#ffe9c4"],
      letters: [98, 46, "#fff4de"],
    };
  },
  // A length of block-printed cloth, the block still lying on it.
  "ceylon-block-print": (look) => {
    const coral = look.palette === "coral";
    const ink = coral ? "#1c2748" : "#a50f2b";
    return {
      printed: 0,
      lands: { on: ".cp-block", from: { x: 262, y: 282, w: 146, h: 116 } },
      layers: [
        <Fragment key="cloth">
          <Sheet fill={coral ? "#f09d8d" : "#f3e5c8"} />
          <Weave src={cloth} size={220} opacity={0.75} blend="multiply" />
          <Ink src={panel} x={0} y={6} w={98} h={88} every={98} fill={ink} />
          <Ink src={hansaFill} x={35} y={118} w={320} h={247} fill={coral ? "#c8452f" : "#d98a1f"} />
          <Ink src={hansa} x={35} y={118} w={320} h={247} fill={ink} />
          {[-330, 400, 765, -695].map((x) => <Ink key={x} src={hansa} x={x} y={118} w={320} h={247} fill={ink} />)}
          <Ink src={panel} x={0} y={512} w={98} h={88} every={98} fill={ink} />
          <Ink src={panel} x={0} y={604} w={98} h={88} every={98} fill={ink} />
        </Fragment>,
      ],
      clasp: <g className="cover-raised"><Pic src={coral ? blockCoral : blockCrimson} x={262} y={282} w={146} h={116} turn={-14} /></g>,
      button: ink,
      font: "Rakkas",
      words: [436, ink],
      letters: [496, 68, ink],
    };
  },
  // A wall of tiles in four columns, with a mask over the plate.
  "sanni-tiles": (look) => {
    const clay = look.palette === "clay";
    return {
      cut: 4,
      layers: [
        <Fragment key="wall">
          {across(390, -1560, 1950).flatMap((x) => [-292.5, 0, 292.5, 585].map((y) => <Pic key={`${x}${y}`} src={clay ? tilesClay : tilesTeal} x={x} y={y} w={390.4} h={292.9} />))}
          {across(97.5, -1560, 1950).map((x) => <path key={x} d={`M${x} -400V1200`} stroke="#1c1a17" strokeOpacity={0.28} strokeWidth={1.4} />)}
          {across(97.5, -390, 1200).map((y) => <path key={y} d={`M-1600 ${y}H2000`} stroke="#1c1a17" strokeOpacity={0.28} strokeWidth={1.4} />)}
          <g className="cover-raised">
            <path d="M58 292H332Q332 318 354 318V470Q332 470 332 496H58Q58 470 36 470V318Q58 318 58 292Z" fill="#fff6e2" />
            <path d="M68 303H322Q324 326 343 328V460Q324 462 322 485H68Q66 462 47 460V328Q66 326 68 303Z" fill="none" stroke="#d93f24" strokeWidth={3.5} />
          </g>
          <g className="cover-raised">
            <circle cx={195} cy={274} r={70} fill="#f6ac1c" />
            <circle cx={195} cy={274} r={64} fill="none" stroke="#d93f24" strokeWidth={7} strokeDasharray="0.1 14.36" strokeLinecap="round" />
            <clipPath id="gc-face"><circle cx={195} cy={274} r={57} /></clipPath>
            <g clipPath="url(#gc-face)"><Pic src={faces} x={135} y={214} w={480} h={240} /></g>
          </g>
        </Fragment>,
      ],
      printed: 0,
      button: clay ? "#a5412a" : "#0f6d73",
      font: "Gemunu Libre",
      words: [376, clay ? "#8a2414" : "#0f5b60"],
      letters: [444, 68, clay ? "#8a2414" : "#c2341c"],
    };
  },
  // Two panels of cotton paper that meet in the middle, poppies pressed across both, and a band round them.
  "poppy-press": (look) => {
    const [stock, ink] = by(look, "palette", { poppy: ["#c1440e", "#f6e6cc"], plum: ["#6b2350", "#f3d9dc"], leaf: ["#2a5636", "#e9e6c4"], ink: ["#2c3872", "#e3e2ee"] }, "poppy") as [string, string];
    const pressed = (src: string, x: number, y: number, w: number, h: number, turn: number) => (
      <g key={`${x}${y}`} transform={`rotate(${turn} ${x + w / 2} ${y + h / 2})`} className="cover-raised cover-pressed">
        <Ink src={src} x={x} y={y} w={w} h={h} fill={ink} />
        <image href={src} x={x} y={y} width={w} height={h} preserveAspectRatio="none" />
      </g>
    );
    return {
      cut: 2,
      layers: [
        <Fragment key="paper">
          <Sheet fill={stock} />
          <Weave src={poppyPaper} size={210} opacity={0.75} blend="hard-light" />
          <g fill="none" stroke={ink} strokeLinecap="round" className="cover-raised">
            <path d="M128 800C120 700 150 560 122 330C118 290 120 250 128 210" strokeWidth={5} />
            <path d="M262 800C280 700 250 600 268 520" strokeWidth={5} /><path d="M330 800C330 640 300 420 316 190" strokeWidth={4} /><path d="M52 800C40 720 60 640 48 570" strokeWidth={4} />
            <path d="M-300 800C-320 640-270 480-290 330M-520 800C-500 700-540 600-520 520M690 800C710 640 660 500 680 320M920 800C900 700 940 620 915 540" strokeWidth={5} />
          </g>
          {pressed(poppyOpen, 16, 52, 226, 225, 8)}
          {pressed(poppySide, 218, 96, 196, 148, 10)}
          {pressed(poppyFan, 176, 486, 176, 139, -6)}
          {pressed(poppySide, -46, 500, 180, 136, -14)}
          {pressed(poppyOpen, -410, 200, 240, 239, 20)}{pressed(poppySide, -620, 440, 200, 151, -8)}{pressed(poppyFan, 580, 220, 210, 166, 8)}{pressed(poppyOpen, 810, 430, 210, 209, -14)}
          {/* The two edges: a step down, a shadow, and the thickness of the paper. */}
          <path d="M195-1000V1800" stroke="#3a2413" strokeOpacity={0.55} strokeWidth={2} /><path d="M198-1000V1800" stroke="#3a2413" strokeOpacity={0.12} strokeWidth={6} /><path d="M193-1000V1800" stroke="#fff" strokeOpacity={0.8} strokeWidth={1.6} />
        </Fragment>,
      ],
      clasp: (
        <g className="cover-raised">
          <rect x={-1600} y={322} width={3600} height={128} fill={ink} />
          <path d="M-1600 329H2000M-1600 443H2000" stroke={stock} strokeOpacity={0.7} strokeWidth={1.2} />
          <path d="M-1600 323H2000" stroke="#fff" strokeOpacity={0.4} strokeWidth={1.4} />
        </g>
      ),
      printed: "clasp",
      button: stock,
      font: "Libre Caslon Display",
      words: [362, stock],
      letters: [418, 56, stock],
    };
  },
  "palace-doors": (look) => {
    const tone = `pw-${look.backdrop ?? "ivory"}`;
    return {
      layers: [
        <g key="left" className={tone}><PalaceLeaf /></g>,
        <g key="right" className={tone} transform={MIRROR}><PalaceLeaf /></g>,
        <g key="wall" className={tone}><svg width={390} height={200} overflow="visible"><Doorway shape={(look.arch ?? "palace") as ArchShape} /></svg></g>,
      ],
      printed: "halves",
      button: by(look, "backdrop", { ivory: "#7a2331", rose: "#84323f", midnight: "#1f2a52", emerald: "#18463a" }, "ivory"),
      font: "DM Serif Display",
      words: [366, "#f0cf86"],
      letters: [424, 56, "#ffe6ac"],
    };
  },
  // A poruwa: a carved arch on its pillars over a stepped platform, with silk hung behind it.
  "ran-poruwa": () => {
    const swans = { left: { x: 28, y: 396, w: 172, h: 172 }, right: { x: 190, y: 396, w: 172, h: 172 } };
    const lamps = { left: { x: -40, y: 492, w: 150, h: 225 }, right: { x: 280, y: 492, w: 150, h: 225 } };
    return {
      layers: [
        <Fragment key="silk">
          <Sheet fill="#8f141c" />
          {across(60).flatMap((x, i) => across(84, -300, 1000).filter((y) => Math.abs(x - 180) > 100 || Math.abs(y + (i % 2) * 42 - 300) > 70).map((y) => <path key={`${x}${y}`} d="M0-15C7-8 7-2 0 3C-7-2-7-8 0-15ZM-3 4C-13 5-15-2-14-8C-7-8-3-3-3 4ZM3 4C13 5 15-2 14-8C7-8 3-3 3 4ZM0 5L3 10L0 15L-3 10Z" transform={`translate(${x + 15} ${y + (i % 2) * 42})`} fill="#e3ab4c" opacity={0.5} />))}
          <Folds every={97.5} strength={0.75} />
          <rect x={-1600} y={690} width={3600} height={700} fill="#4b080c" />
          <Ink src={panel} x={0} y={694} w={98} h={82} every={98} fill="#e3ab4c" />
        </Fragment>,
        <Fragment key="platform">
          <linearGradient id="gc-step" x2="0" y2="1"><stop offset="0" stopColor="#f8dd95" /><stop offset="0.45" stopColor="#d59f3e" /><stop offset="1" stopColor="#8a5a1a" /></linearGradient>
          {/* The arch's own carved feet, one on another, make the pillars. */}
          {[0, 1, 2].flatMap((i) => [false, true].map((right) => (
            <g key={`${i}${right}`} transform={right ? MIRROR : undefined}>
              <svg x={0} y={292 + i * 92} width={62} height={96} viewBox="14 478 172 262" preserveAspectRatio="none"><image href={arch} width={1110} height={740} /></svg>
            </g>
          )))}
          {[[14, 562, 362, 46], [-6, 606, 402, 48], [-28, 652, 446, 62]].map(([x, y, w, h]) => (
            <g key={y} className="cover-raised">
              <rect x={x} y={y} width={w} height={h} fill="#6d0d14" />
              <clipPath id={`gc-step${y}`}><rect x={x} y={y! + 8} width={w} height={h! - 14} /></clipPath>
              <g clipPath={`url(#gc-step${y})`}><Ink src={panel} x={0} y={y! + 2} w={49} h={h! - 4} every={49} fill="#e9b553" /></g>
              <rect x={x! - 5} y={y} width={w! + 10} height={8} rx={2} fill="url(#gc-step)" />
              <rect x={x} y={y! + h! - 6} width={w} height={6} fill="url(#gc-step)" />
            </g>
          ))}
          <ellipse cx={195} cy={566} rx={150} ry={7} fill="#2a0507" opacity={0.45} />
        </Fragment>,
      ],
      clasp: <image href={arch} x={-6} y={28} width={402} height={268} className="cover-raised" />,
      lands: { on: ".ran-arch", from: { x: -6, y: 28, w: 402, h: 268 } },
      more: (["left", "right"] as const).flatMap((side) => [
        { art: <Pic src={swan} {...swans[side]} flip={side === "right"} />, lands: { on: ".ran-swan img", side, from: swans[side] } },
        { art: <Pic src={ranLamp} {...lamps[side]} />, lands: { on: ".ran-lamp img", side, from: lamps[side] } },
      ]),
      printed: 0,
      button: "#8a1218",
      font: "Cinzel",
      words: [262, "#ffe0a0"],
      letters: [336, 62, "#ffe9b8"],
    };
  },
  // A pond grown over with leaves, and one flower. The water falls until it is the card's lake.
  nelum: () => ({
    foot: true,
    layers: [
      <Fragment key="water">
        <linearGradient id="gc-pond" gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={0} y2={780}><stop offset="0" stopColor="#3b7d70" /><stop offset="0.5" stopColor="#25605a" /><stop offset="1" stopColor="#143f3f" /></linearGradient>
        <rect {...FAR} fill="url(#gc-pond)" />
        {across(74, -40, 800).map((y, i) => <path key={y} d={`M${-1500 + ((i * 97) % 160)} ${y}q40 -9 80 0t80 0`} stroke="#bfe3d3" strokeOpacity={0.4} strokeWidth={1.8} fill="none" strokeLinecap="round" />)}
        {across(210, -1500, 1900).flatMap((x, i) => [40, 190, 300, 470].map((y, k) => <path key={`${x}${y}`} d={`M${x + ((i + k * 3) % 5) * 22} ${y + (i % 3) * 14}q22-7 44 0t44 0`} stroke="#cdebdd" strokeOpacity={0.34} strokeWidth={1.7} fill="none" strokeLinecap="round" />))}
      </Fragment>,
      <Fragment key="left">
        {[[-760, 440, 560, 0], [-420, 400, 520, 1], [-250, 330, 380, 1], [-300, 520, 560, 0], [-250, -150, 380, 1], [-620, -130, 420, 0]].map(([x, y, w, f]) => <Pic key={x! * 7 + y!} src={lotusLeaves} x={x!} y={y!} w={w!} h={w! / 1.5} flip={!!f} turn={y! < 0 ? 168 : 0} />)}
      </Fragment>,
      <Fragment key="right">
        {[[590, 440, 560, 1], [290, 400, 520, 0], [270, 330, 380, 0], [130, 540, 560, 1], [258, -150, 380, 0], [590, -130, 420, 1]].map(([x, y, w, f]) => <Pic key={x! * 7 + y!} src={lotusLeaves} x={x!} y={y!} w={w!} h={w! / 1.5} flip={!!f} turn={y! < 0 ? 192 : 0} />)}
      </Fragment>,
    ],
    // The card's plant, twice as near. It moves as one, so all of it is here.
    clasp: <Pic src={lotusLeaves} {...PLANT.leaves} />,
    lands: { on: 'img[src*="/leaves"]', from: PLANT.leaves },
    more: [
      { art: <Pic src={lotus} {...PLANT.small} />, lands: { on: 'img[src*="/lotus"]', side: "left", from: PLANT.small } },
      { art: <Pic src={lotus} {...PLANT.flower} />, lands: { on: 'img[src*="/lotus"]', from: PLANT.flower } },
      { art: <Pic src={butterfly} {...PLANT.near} turn={18} />, lands: { on: 'img[src*="/butterfly"]', side: "right", from: PLANT.near } },
      { art: <Pic src={butterfly} {...PLANT.far} turn={-20} />, lands: { on: 'img[src*="/butterfly"]', side: "left", from: PLANT.far } },
    ],
    printed: 0,
    button: "#a8506a",
    font: "Pinyon Script",
    words: [104, "#ffe3da"],
    letters: [184, 80, "#fff3ea"],
  }),
  // His tail spread over the night. He and it are the card's own, close up.
  "mayura-raathri": () => ({
    layers: [
      <Fragment key="night">
        <Sheet fill="#0a1230" />
        <Stars />
        <Pic src={araliya} x={-40} y={-60} w={180} h={180} />
        <Pic src={araliya} x={250} y={-60} w={180} h={180} flip />
      </Fragment>,
    ],
    clasp: (
      <>
        <Pic src={tail} x={-105} y={236} w={600} h={400} />
        <g className="cover-raised"><Pic src={peacock} x={10} y={293} w={353} h={353} /></g>
      </>
    ),
    lands: { on: 'img[src*="/tail"]', from: { x: -105, y: 236, w: 600, h: 400 } },
    printed: 0,
    button: "#1d3a7c",
    font: "Italiana",
    words: [142, "#e6c581"],
    letters: [212, 70, "#f6e3b0"],
  }),
  field: () => ({
    front: FieldFront,
    printed: 0,
    foot: true,
    layers: [
      <Fragment key="field">
        <linearGradient id="gc-dusk" gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={0} y2={620}><stop offset="0" stopColor="#e8803a" /><stop offset="0.6" stopColor="#f8b95a" /><stop offset="1" stopColor="#ffe3a0" /></linearGradient>
        <rect {...FAR} fill="url(#gc-dusk)" />
        {[250, 200, 160].map((r) => <circle key={r} cx={195} cy={228} r={r} fill="#fff0c2" opacity={0.2} />)}
        <circle cx={195} cy={228} r={128} fill="#fff6dc" />
        <path d="M-1500 560C-900 520-300 548 195 540C700 530 1300 556 1900 536V1700H-1500Z" fill="#c9742c" />
        <Pic src={fieldTree} x={0} y={44} w={390} h={844.5} />
        <Scenery src={fieldGrass} y={-66} />
        <Pic src={fieldCouple} x={92} y={524} w={170} h={227} />
      </Fragment>,
    ],
    // The ribbon is tied across the front, and goes first.
    clasp: (
      <g fill="none" strokeLinecap="round">
        {[["#b4511a", 19, 3], ["#f0942f", 15, 0], ["#ffd68a", 4, -4]].map(([colour, width, dy]) => (
          <path key={colour} transform={`translate(0 ${dy})`} d="M-1500 386C-900 330-420 430-60 372C60 352 120 402 195 378C280 350 330 400 460 366C820 300 1300 420 1900 350" stroke={String(colour)} strokeWidth={width} />
        ))}
      </g>
    ),
    button: "#9a4a10",
    font: "Field Lux",
    words: [186, "#8a4712"],
    letters: [258, 68, "#4a2206"],
  }),
  kite: () => ({
    printed: 0,
    front: KiteFront,
    foot: true,
    layers: [
      <Fragment key="sky">
        <linearGradient id="gc-sky" gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={0} y2={600}><stop offset="0" stopColor="#0f4a8a" /><stop offset="1" stopColor="#8fc4e8" /></linearGradient>
        <rect {...FAR} fill="url(#gc-sky)" />
        {[[20, 90, 1.5], [350, 60, 1.2], [370, 440, 1.7], [10, 470, 1.4], [-320, 220, 2], [-620, 420, 1.8], [680, 200, 2.1], [960, 380, 1.8]].map(([x, y, size]) => (
          <path key={x} transform={`translate(${x} ${y}) scale(${size})`} d="M-52 14C-60-2-38-14-26-6C-20-26 12-26 16-6C32-16 56-4 48 14Z" fill="#fff" opacity={0.72} />
        ))}
        <Scenery src={kiteGrass} y={-66} />
        <Pic src={kiteCouple} x={34} y={552} w={156} h={208} />
      </Fragment>,
    ],
    clasp: (
      <>
        <path d="M200 330C250 420 340 470 290 540C250 590 190 556 154 578" fill="none" stroke="#fff6e2" strokeWidth={1.6} />
        <g className="cover-raised"><Pic src={kite} x={-55} y={24} w={470} h={627} /></g>
        <circle cx={195} cy={219} r={82} fill="#fff6e2" className="cover-raised" />
        <circle cx={195} cy={219} r={75} fill="none" stroke="#c22a22" strokeWidth={2} strokeDasharray="7 5" />
      </>
    ),
    button: "#1c5a99",
    font: "Kite Gloock",
    words: [198, "#8f2019"],
    letters: [246, 46, "#8f2019"],
  }),
  bloom: () => ({
    printed: 0,
    front: BloomFront,
    foot: true,
    layers: [
      <Fragment key="garden"><Sheet fill="#0d2414" /><Scenery src={bloomGarden} y={-64} /></Fragment>,
      ...PETALS.map((turn, i) => (
        <g key={turn} transform={`translate(195 306) rotate(${turn})`}>
          <radialGradient id="gc-petal" gradientUnits="userSpaceOnUse" cx={0} cy={0} r={230}><stop offset="0.2" stopColor="#c9431c" /><stop offset="0.55" stopColor="#f0803c" /><stop offset="1" stopColor="#ffc777" /></radialGradient>
          <path d={PETAL} fill="url(#gc-petal)" transform={i < 3 ? "scale(1.06)" : "scale(0.94)"} className="cover-raised" />
          {[-34, -24, -14, -5, 5, 14, 24, 34].map((a) => <path key={a} d="M0-40Q3-110 0-182" transform={`rotate(${a})`} fill="none" stroke="#a8371a" strokeOpacity={0.28} strokeWidth={1.3} />)}
        </g>
      )),
      <Scenery key="group" src={bloomGroup} y={-58} />,
    ],
    clasp: (
      <g transform="translate(195 306)">
        {Array.from({ length: 44 }, (_, i) => (
          <g key={i} transform={`rotate(${(i * 360) / 44})`}>
            <path d={`M0-70V${-90 - (i % 3) * 7}`} stroke="#f7e08a" strokeWidth={1.2} />
            <ellipse cy={-92 - (i % 3) * 7} rx={2.6} ry={4} fill="#ffe873" />
          </g>
        ))}
        <circle r={79} fill="#1c4526" className="cover-raised" />
        <circle r={72} fill="none" stroke="#f3f07c" strokeOpacity={0.6} strokeWidth={1.4} strokeDasharray="3 5" />
      </g>
    ),
    button: "#1c4526",
    font: "Bloom Hanken",
    words: [288, "#f3f07c"],
    letters: [330, 40, "#f3f07c"],
  }),
  handa: () => ({
    printed: 0,
    front: HandaFront,
    foot: true,
    layers: [
      <Fragment key="lagoon">
        <Sheet fill="#0b1a30" />
        <Scenery src={handaLagoon} y={-64} />
        <Stars />
        <Pic src={handaCouple} x={64} y={534} w={262} h={172} />
      </Fragment>,
    ],
    clasp: (
      <>
        <radialGradient id="gc-halo"><stop offset="0.45" stopColor="#f5ecd6" stopOpacity={0.5} /><stop offset="1" stopColor="#f5ecd6" stopOpacity={0} /></radialGradient>
        <radialGradient id="gc-sea"><stop offset="0.3" stopColor="#a89668" stopOpacity={0.26} /><stop offset="1" stopColor="#a89668" stopOpacity={0} /></radialGradient>
        <radialGradient id="gc-moon" cx="0.38" cy="0.34" r="0.75"><stop offset="0" stopColor="#fffbef" /><stop offset="0.7" stopColor="#efe4c8" /><stop offset="1" stopColor="#cdbd96" /></radialGradient>
        <circle cx={195} cy={252} r={250} fill="url(#gc-halo)" />
        <circle cx={195} cy={252} r={122} fill="url(#gc-moon)" />
        {[[140, 200, 24], [252, 190, 17], [270, 262, 26], [134, 302, 19], [212, 332, 24], [184, 166, 12], [112, 252, 11]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r! * 1.3} ry={r} fill="url(#gc-sea)" />)}
      </>
    ),
    button: "#25456f",
    font: "Handa NSD",
    words: [226, "#3b4a63"],
    letters: [282, 58, "#152743"],
  }),
  jambu: () => ({
    layers: [
      <Fragment key="paper">
        <Sheet fill="#214a2c" />
        {across(330, -1290, 1700).flatMap((x) => [
          <Pic key={`a${x}`} src={jambuPair} x={x - 96} y={-28} w={150} h={153} turn={-12} />,
          <Pic key={`b${x}`} src={jambuOne} x={x + 222} y={-34} w={96} h={192} turn={14} />,
          <Pic key={`c${x}`} src={jambuOne} x={x - 80} y={300} w={90} h={180} turn={-22} />,
          <Pic key={`d${x}`} src={jambuPair} x={x + 210} y={560} w={140} h={143} turn={12} />,
          <Pic key={`e${x}`} src={jambuPair} x={x - 90} y={628} w={160} h={163} turn={10} />,
        ])}
      </Fragment>,
    ],
    clasp: <g className="cover-raised"><Pic src={jambuLeaf} x={52} y={300} w={300} h={332} /></g>,
    lands: { on: 'img[src*="/leaf"]', from: { x: 52, y: 300, w: 300, h: 332 } },
    printed: 0,
    button: "#a51428",
    font: "Viaoda Libre",
    words: [168, "#f3d9b0"],
    letters: [246, 84, "#fff3dc"],
  }),
  // Two glasses, and the moment they touch.
  cheers: (look) => {
    const palette = ["blush", "butter", "mint", "sky"].includes(look.palette ?? "") ? look.palette! : "blush";
    const [stock, ink] = { blush: ["#f7cfd6", "#7a1530"], butter: ["#f9e4a2", "#a8301a"], mint: ["#cde4ce", "#17553a"], sky: ["#c8dcf1", "#24387a"] }[palette] as [string, string];
    const art = (name: string) => CHEERS[`../presets/cheers/art/${name}-${palette}.webp`]!;
    return {
      printed: 0,
      layers: [
        <Fragment key="table">
          <Sheet fill={stock} />
          {across(52).flatMap((x, i) => [30, 134, 238, 342, 446, 550, 654, 758].map((y, k) => ((i + k) % 2 ? <circle key={`${x}${y}`} cx={x + 26} cy={y} r={3} fill={ink} opacity={0.2} /> : <path key={`${x}${y}`} d="M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z" transform={`translate(${x + 26} ${y})`} fill={ink} opacity={0.24} />)))}
          {[[-250, "thambili", 0], [-460, "wine", 0], [440, "thambili", 1], [650, "wine", 1]].map(([x, name, f]) => <Pic key={x} src={art(String(name))} x={+x!} y={330} w={200} h={344} flip={!!f} />)}
        <g stroke={ink} strokeLinecap="round" fill="none">
          {Array.from({ length: 13 }, (_, i) => {
            const a = Math.PI + (i / 12) * Math.PI;
            const [from, to] = i % 2 ? [22, 44] : [22, 66];
            return <path key={i} d={`M${195 + Math.cos(a) * from} ${306 + Math.sin(a) * from}L${195 + Math.cos(a) * to} ${306 + Math.sin(a) * to}`} strokeWidth={3} />;
          })}
        </g>
        </Fragment>,
        <Pic key="left" src={art("coupe")} x={-46} y={318} w={321} h={500} turn={12} />,
        <Pic key="right" src={art("coupe")} x={115} y={318} w={321} h={500} turn={12} flip />,
      ],
      button: ink,
      font: "Imperial Script",
      words: [108, ink],
      letters: [208, 108, ink],
    };
  },
  // A present: striped paper, a satin ribbon, and its tag.
  bow: () => ({
    cut: 2,
    layers: [
      <Fragment key="paper">
        <Sheet fill="#fbe3e8" />
        {across(48, -2400, 2800).map((x) => <path key={x} d={`M${x} -900L${x + 700} 1700`} stroke="#f3b3c4" strokeWidth={20} />)}
        <linearGradient id="gc-satin" x2="1" y2="0"><stop offset="0" stopColor="#d9668a" /><stop offset="0.3" stopColor="#f7a9bf" /><stop offset="0.55" stopColor="#ee86a4" /><stop offset="0.8" stopColor="#fbc3d2" /><stop offset="1" stopColor="#d15c80" /></linearGradient>
        <linearGradient id="gc-satin2" x2="0" y2="1"><stop offset="0" stopColor="#d9668a" /><stop offset="0.3" stopColor="#f7a9bf" /><stop offset="0.55" stopColor="#ee86a4" /><stop offset="0.8" stopColor="#fbc3d2" /><stop offset="1" stopColor="#d15c80" /></linearGradient>
        <rect x={-1600} y={212} width={3600} height={58} fill="url(#gc-satin2)" className="cover-raised" />
        <rect x={166} y={-900} width={58} height={2700} fill="url(#gc-satin)" className="cover-raised" />
        <g className="cover-raised">
          <path d="M92 446L128 408H262L298 446V586Q298 598 286 598H104Q92 598 92 586Z" fill="#fffaf3" />
          <path d="M102 450L132 418H258L288 450V588H102Z" fill="none" stroke="#e59ab0" strokeWidth={1.4} />
          <circle cx={195} cy={430} r={7} fill="#f3b3c4" stroke="#a53a60" strokeWidth={1.4} />
        </g>
      </Fragment>,
    ],
    clasp: <g className="cover-raised"><Pic src={bow} x={17} y={62} w={356} h={354} /></g>,
    lands: { on: ".bw-bow img", from: { x: 17, y: 62, w: 356, h: 354 } },
    printed: 0,
    button: "#a53a60",
    font: "Petit Formal Script",
    words: [484, "#a8627a"],
    letters: [546, 46, "#a53a60"],
  }),
  "little-racer": () => ({
    printed: 0,
    lands: { on: ".lr-car", from: { x: 18, y: 428, w: 354, h: 202 } },
    layers: [
      <Fragment key="road">
        <Sheet fill="#ffe9b0" />
        {Array.from({ length: 18 }, (_, i) => <path key={i} d="M0 0L-250-3000H250Z" transform={`translate(195 430) rotate(${i * 20})`} fill="#ffd879" />)}
        <path d="M-1600 520C-1200 420-900 470-560 500C-300 400-60 430 100 486C280 400 460 420 640 500C900 420 1300 440 2000 500V1800H-1600Z" fill="#8fbf6a" />
        <path d="M-1600 560C-900 500-300 560 195 528C700 500 1300 560 2000 530V1800H-1600Z" fill="#6fa553" />
        <rect x={-1600} y={574} width={3600} height={1300} fill="#3a4152" />
        <path d="M-1600 580H2000" stroke="#fffaf0" strokeWidth={4} />
        <path d="M-1600 668H2000" stroke="#ffd879" strokeWidth={7} strokeDasharray="46 34" />
        {/* The start gate, with the name on it. */}
        <path d="M30 120V584M360 120V584" stroke="#24365c" strokeWidth={13} />
        <path d="M30 120V584M360 120V584" stroke="#fffaf0" strokeWidth={13} strokeDasharray="22 22" />
        <g className="cover-raised">
          <rect x={6} y={128} width={378} height={192} rx={10} fill="#cf2b20" />
          <rect x={16} y={166} width={358} height={116} fill="#fffaf0" />
          {[138, 284].map((y) => Array.from({ length: 26 }, (_, i) => <rect key={`${y}${i}`} x={16 + i * 13.77} y={y + (i % 2) * 13} width={13.77} height={13} fill="#fffaf0" />))}
        </g>
        {across(60, -900, 1300).map((x, i) => <path key={x} d={`M${x} 40Q${x + 30} 58 ${x + 60} 40M${x + 14} 47h32l-16 34Z`} fill={["#cf2b20", "#24365c", "#4f9a94"][i % 3]} stroke="#24365c" strokeWidth={1} />)}
      </Fragment>,
    ],
    clasp: <g className="cover-car"><Pic src={car} x={18} y={428} w={354} h={202} /></g>,
    button: "#cf2b20",
    font: "Shrikhand",
    words: [194, "#24365c"],
    letters: [256, 62, "#cf2b20"],
  }),
};

export const coverFor = (card: Pick<Card, "preset" | "look">): Cover => COVERS[card.preset](card.look);

/** The first letter as it is read, so a Sinhala letter keeps its vowel sign. */
function initial(name: string) {
  const [first] = new Intl.Segmenter("si", { granularity: "grapheme" }).segment(name.trim());
  return first?.segment.toUpperCase() ?? "";
}

export function CoverSheet({ foot, children }: { foot?: boolean; children: ReactNode }) {
  return (
    <svg viewBox="0 0 390 780" preserveAspectRatio={foot ? "xMidYMax" : undefined} className="guest-sheet">
      {children}
    </svg>
  );
}

/** What is written on the front. A birthday has the whole name, a wedding both first letters. */
export function CoverTitle({ card, cover, words }: { card: Card; cover: Cover; words: string }) {
  const { font, letters, words: [wordsY, wordsInk] } = cover;
  const [y, size, ink] = letters;
  const two = card.name2.trim() !== "";
  const name = card.name1.trim().toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  return (
    <>
      <text x={195} y={wordsY} fill={wordsInk} fontSize={size > 60 ? 19 : 16} className="guest-invited">{words}</text>
      <text x={195} y={y} fill={ink} fontSize={two ? size : Math.min(size, (size > 100 ? 620 : 400) / Math.max(name.length, 1))} style={{ fontFamily: `"${font}", "Abhaya Libre", "Noto Serif Sinhala", serif` }} className="guest-letters">
        {two ? `${initial(card.name1)} & ${initial(card.name2)}` : name}
      </text>
    </>
  );
}
