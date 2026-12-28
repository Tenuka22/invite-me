import type { Card, PresetId } from "@invite-me/api/invites/card";
import { type ReactNode, useId } from "react";

import bloomGroup from "@/presets/bloom/layers/bloom_group.webp";
import bow from "@/presets/bow/art/bow.webp";
import bowCake from "@/presets/bow/art/cake.webp";
import blockCoral from "@/presets/ceylon-block-print/ink/block-coral.webp";
import blockCrimson from "@/presets/ceylon-block-print/ink/block-crimson.webp";
import cloth from "@/presets/ceylon-block-print/ink/cloth.webp";
import hansa from "@/presets/ceylon-block-print/ink/hansa-line.webp";
import panel from "@/presets/ceylon-block-print/ink/panel.webp";
import fieldCouple from "@/presets/field/layers/couple.webp";
import fieldGrass from "@/presets/field/layers/field_fg.webp";
import handaCouple from "@/presets/handa/layers/handa_couple.webp";
import jambuHalf from "@/presets/jambu/art/half.webp";
import jambuKiss from "@/presets/jambu/art/kiss-1.webp";
import jambuLeaf from "@/presets/jambu/art/leaf.webp";
import jambuOne from "@/presets/jambu/art/one.webp";
import jambuPair from "@/presets/jambu/art/pair.webp";
import kite from "@/presets/kite/layers/kite.webp";
import kiteCouple from "@/presets/kite/layers/kite_couple.webp";
import kiteGrass from "@/presets/kite/layers/kite_fg.webp";
import car from "@/presets/little-racer/art/car.webp";
import gardenBow from "@/presets/mal-uyana/bow.svg";
import araliya from "@/presets/mayura-raathri/art/araliya.webp";
import peacock from "@/presets/mayura-raathri/art/body.webp";
import tail from "@/presets/mayura-raathri/art/tail.webp";
import butterfly from "@/presets/nelum/art/butterfly.webp";
import lotusLeaves from "@/presets/nelum/art/leaves.webp";
import lotus from "@/presets/nelum/art/lotus.webp";
import palaceLamp from "@/presets/palace-doors/hall/lamp.webp";
import poppyFan from "@/presets/poppy-press/art/fan.webp";
import poppyOpen from "@/presets/poppy-press/art/open.webp";
import poppySide from "@/presets/poppy-press/art/side.webp";
import arch from "@/presets/ran-poruwa/art/arch.webp";
import ranLamp from "@/presets/ran-poruwa/art/lamp.webp";
import swan from "@/presets/ran-poruwa/art/swan.webp";
import tilesClay from "@/presets/sanni-tiles/glaze/tiles-clay.webp";
import tilesTeal from "@/presets/sanni-tiles/glaze/tiles-teal.webp";
import wallClay from "@/presets/sanni-tiles/glaze/wall-clay.webp";
import wallTeal from "@/presets/sanni-tiles/glaze/wall-teal.webp";
import { Necklaces, Padakkam } from "@/presets/traditional-golden-caller/jewellery";

/*
 * The closed cover of every design, each cut from the design's own material. All are drawn on one 390 x 780 sheet whose
 * paper runs on past its edges, with a hole of the design's own shape through which the real card is seen.
 */

/** How a design's cover gets out of the way. Each has its rules in `guest-cover.css`; the number is how many pieces it is cut into. */
export const METHODS = {
  curtain: 2, gate: 2, doors: 2, through: 1, roll: 1, tiles: 6, petals: 4, drape: 2, sink: 1, fan: 1, wind: 1, fly: 1, blossom: 1, moon: 1, slice: 2, clink: 2, unwrap: 2, tow: 1,
  // What a host may choose instead, for any design.
  book: 1, lift: 1,
} as const;
export type Method = keyof typeof METHODS;

type Cover = {
  method: Method;
  /** The sheet's colour, and that of what is written on it. */
  stock: string;
  ink: string;
  /** The hole, as a path. */
  hole: string;
  /** A picture repeated over the sheet: its address, size, and how strongly it shows. */
  weave?: readonly [href: string, size: number, opacity: number];
  font: string;
  /** Where the small line and the letters stand, and how large the letters are. */
  words: number;
  letters: readonly [y: number, size: number];
  /** The colour of "Open", where the sheet itself is too pale to carry white words. */
  button?: string;
  /** The colour of the letters when they lie on something else than the sheet. */
  lettersInk?: string;
  /** What stands at the foot is a picture that ends there, so the sheet keeps to the bottom of a tall screen. */
  foot?: true;
  /** Under the letters, over the sheet and round the hole. */
  art: ReactNode;
};

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** A round edge pulled in and out: `waves` times, by `depth` of its radius. With `lobes` the waves are petals, full outside and sharp where they meet. */
function wavy(cx: number, cy: number, rx: number, ry: number, waves: number, depth: number, turn = 0, lobes = false) {
  const steps = waves * (lobes ? 26 : 8);
  return `M${Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const r = 1 + depth * (lobes ? 2 * Math.abs(Math.cos((a * waves + turn) / 2)) - 1 : Math.cos(a * waves + turn));
    return `${(cx + Math.cos(a) * rx * r).toFixed(1)} ${(cy + Math.sin(a) * ry * r).toFixed(1)}`;
  }).join("L")}Z`;
}

type Box = { x: number; y: number; w: number; h: number; turn?: number; flip?: boolean };
function Pic({ src, x, y, w, h, turn = 0, flip = false }: Box & { src: string }) {
  return <image href={src} width={w} height={h} transform={`translate(${flip ? x + w : x} ${y}) ${flip ? "scale(-1 1)" : ""} rotate(${turn} ${w / 2} ${h / 2})`} />;
}
/** The foot of a tall picture, carried on to both sides in mirror image so a wide screen shows no end. */
function Ground({ src, y }: { src: string; y: number }) {
  return [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => <Pic key={i} src={src} x={i * 390} y={y} w={390} h={844.500} flip={i % 2 !== 0} />);
}
/** A picture used as a stencil for one colour. `every` repeats it across. */
function Ink({ src, x, y, w, h, fill, every }: Box & { src: string; fill: string; every?: number }) {
  const id = useId();
  const across = every ? Array.from({ length: Math.ceil(3400 / every) }, (_, i) => -1500 + i * every) : [x];
  return (
    <>
      <mask id={id} style={{ maskType: "alpha" }} maskUnits="userSpaceOnUse" x={every ? -1500 : x} y={y} width={every ? 3400 : w} height={h}>
        {across.map((left) => (
          <image key={left} href={src} x={left} y={y} width={w} height={h} preserveAspectRatio="none" />
        ))}
      </mask>
      <rect x={every ? -1500 : x} y={y} width={every ? 3400 : w} height={h} fill={fill} mask={`url(#${id})`} />
    </>
  );
}
/** The edge of the hole in several lines, the widest first. */
const Rim = ({ d, lines }: { d: string; lines: readonly (readonly [colour: string, width: number, dash?: string])[] }) =>
  lines.map(([colour, width, dash]) => <path key={`${colour}${width}`} d={d} fill="none" stroke={colour} strokeWidth={width} strokeDasharray={dash} strokeLinecap={dash ? "round" : undefined} strokeLinejoin="round" />);
const Stars = ({ colour }: { colour: string }) =>
  Array.from({ length: 150 }, (_, i) => <circle key={i} cx={-900 + ((i * 397) % 2200)} cy={(i * 211) % 700} r={0.5 + (i % 4) * 0.35} fill={colour} opacity={0.35 + (i % 5) * 0.13} />);

/** One of a design's colour sets, by the look the host chose. */
const by = <T,>(look: Card["look"], key: string, sets: Record<string, T>, first: string): T => sets[look[key] ?? first] ?? sets[first]!;

const OGEE = "M70 392V214C70 128 164 122 195 66C226 122 320 128 320 214V392Z";
const GARDEN = "M72 402V206C72 60 318 60 318 206V402Z";
const FOIL = "M84 398V236C66 224 68 192 92 184C84 152 112 130 138 140C146 108 176 96 195 74C214 96 244 108 252 140C278 130 306 152 298 184C322 192 324 224 306 236V398Z";
const PORUWA = "M58 382V246C70 202 130 186 195 186C260 186 320 202 332 246V382Z";
const POINTED = "M76 398V230C76 150 150 116 195 62C240 116 314 150 314 230V398Z";
const KITE = "M195 58L332 214L195 420L58 214Z";
const CHEERS = import.meta.glob<string>("../presets/cheers/art/*.webp", { eager: true, import: "default", query: "?url" });

/** Leaves and roses up one side of the garden's gate. */
const LEAVES = Array.from({ length: 15 }, (_, i) => {
  const t = i / 14;
  return { x: 26 + Math.sin(t * 5) * 9 + (1 - t) ** 3 * 62, y: 742 - t * 330, turn: (i % 2 ? 58 : -48) + Math.sin(t * 5) * 14, size: 1.15 - t * 0.5 };
});
const Vine = () => (
  <>
    <path d={`M${LEAVES.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`} fill="none" stroke="#dfe8d2" strokeWidth={1.8} />
    {LEAVES.map(({ x, y, turn, size }, i) => (
      <path key={y} d="M0 0C-10-9-9-24 0-34C9-24 10-9 0 0Z" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${size.toFixed(2)})`} fill={i % 2 ? "#a9bd98" : "#8fa67d"} stroke="#eef3e4" strokeWidth={0.8} />
    ))}
    {([[44, 712, 1.1, "#fff8ec"], [92, 736, 0.9, "#f3c6b8"], [27, 660, 0.75, "#f8ddcd"], [20, 590, 0.55, "#fff8ec"]] as const).map(([x, y, size, fill]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`} stroke="#d8c3a4" strokeWidth={0.8}>
        {[0, 72, 144, 216, 288].map((turn) => (
          <path key={turn} d="M0 0C-15-4-16-22 0-24C16-22 15-4 0 0Z" transform={`rotate(${turn})`} fill={fill} />
        ))}
        <circle r={5.5} fill="#e8b95a" />
      </g>
    ))}
  </>
);

const swell = (y: number, height: number, step: number) => `M-1500 1700V${y}${Array.from({ length: Math.ceil(3400 / step) }, () => `q${step / 2} ${-height} ${step} 0`).join("")}V1700Z`;

const COVERS: Record<PresetId, (look: Card["look"]) => Cover> = {
  "traditional-golden-caller": (look) => ({
    method: "curtain",
    stock: by(look, "backdrop", { ivory: "#4a1420", rose: "#6b2433", midnight: "#0b1024", emerald: "#08211a" }, "ivory"),
    ink: "#f2d590",
    hole: OGEE,
    font: "Playfair Display",
    words: 428,
    letters: [607, 25],
    lettersInk: "#5d1220",
    art: (
      <g className={`kb-${look.backdrop ?? "ivory"} ${{ sapphire: "kb-sapphire", pearl: "kb-pearl-stones" }[look.gem ?? ""] ?? "kb-ruby"}`}>
        <Rim d={OGEE} lines={[["#7c4d14", 13], ["#d9aa4c", 10], ["#fbe9b4", 5, "0 8.500"]]} />
        <svg x={0} y={442} width={390} height={190}><Necklaces /></svg>
        <svg x={127} y={530} width={136} height={136}><Padakkam /></svg>
      </g>
    ),
  }),
  "mal-uyana": () => ({
    method: "gate",
    stock: "#6d8460",
    ink: "#fffaf0",
    hole: GARDEN,
    font: "Pinyon Script",
    words: 462,
    letters: [552, 52],
    lettersInk: "#46382b",
    art: (
      <>
        <Rim d={GARDEN} lines={[["#4f6345", 19], ["#f8efdf", 14], ["#d9c7a6", 1.2]]} />
        <Vine />
        <g transform="translate(390) scale(-1 1)"><Vine /></g>
        <path d="M92 492H298V580Q195 592 92 580Z" fill="#fdf6e8" stroke="#e6d6ba" />
        <Pic src={gardenBow} x={72} y={474} w={42} h={45} />
        <Pic src={gardenBow} x={276} y={474} w={42} h={45} flip />
      </>
    ),
  }),
  "beira-dusk": (look) => {
    const [stock, a, b, c] = by(look, "hour", { golden: ["#7c3320", "#a84d2a", "#d9803a", "#f9bd5b"], dusk: ["#17414f", "#5d3a5e", "#b3523f", "#f08c4b"], moon: ["#142242", "#263a66", "#4a6590", "#a3bfcd"] }, "dusk") as [string, string, string, string];
    const cloud = (grow: number, turn: number) => wavy(195, 240, 124 + grow, 128 + grow, 8, 0.045, turn, true);
    return {
      method: "through",
      stock,
      ink: "#fff4de",
      hole: cloud(0, 0.4),
      font: "Gloock",
      words: 470,
      letters: [530, 50],
      art: (
        <>
          {([[46, 2.6, a], [30, 1.5, b], [14, 0.8, c]] as const).map(([grow, turn, fill]) => (
            <path key={grow} d={`${cloud(grow, turn)} ${cloud(0, 0.4)}`} fillRule="evenodd" fill={fill} className="cover-raised" />
          ))}
          <path d={swell(626, 9, 64)} fill={`color-mix(in oklab, ${stock} 78%, #7fc0c4)`} className="cover-raised" />
          <path d={swell(668, 12, 92)} fill={`color-mix(in oklab, ${stock} 88%, #5aa0a8)`} className="cover-raised" />
          <path d={swell(714, 14, 120)} fill={stock} className="cover-raised" />
          {([[62, 650, 1], [318, 640, 0.8], [250, 690, 1.15]] as const).map(([x, y, size]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
              <circle cy={-9} r={20} fill="#ffcf7a" opacity={0.22} />
              <path d="M-13 0L-8 9H8L13 0L6 3L0-3L-6 3Z" fill="#fdeccb" />
              <path d="M0-19C4-13 5-10 0-5C-5-10-4-13 0-19Z" fill="#ffc85c" />
            </g>
          ))}
        </>
      ),
    };
  },
  "ceylon-block-print": (look) => {
    const coral = look.palette === "coral";
    const ink = coral ? "#1c2748" : "#a50f2b";
    const hole = "M74 118H316V398H74Z";
    return {
      method: "roll",
      stock: coral ? "#f09d8d" : "#f5e9cf",
      ink,
      button: ink,
      weave: [cloth, 220, 0.6],
      hole,
      font: "Rakkas",
      words: 584,
      letters: [640, 52],
      art: (
        <>
          <Ink src={panel} x={0} y={4} w={98} h={88} every={98} fill={ink} />
          <Rim d={hole} lines={[[ink, 9], [coral ? "#f6dfd2" : "#fbf3df", 5], [ink, 2, "0 6"]]} />
          <Ink src={hansa} x={48} y={414} w={176} h={136} fill={ink} />
          <Pic src={coral ? blockCoral : blockCrimson} x={222} y={430} w={134} h={106} turn={-7} />
          <Ink src={panel} x={0} y={672} w={98} h={88} every={98} fill={ink} />
        </>
      ),
    };
  },
  "sanni-tiles": (look) => {
    const clay = look.palette === "clay";
    const sheet = clay ? tilesClay : tilesTeal;
    const hole = circle(195, 268, 124);
    return {
      method: "tiles",
      stock: clay ? "#a5412a" : "#0f7a80",
      ink: "#fff3da",
      weave: [clay ? wallClay : wallTeal, 195, 1],
      hole,
      font: "Gemunu Libre",
      words: 460,
      letters: [530, 54],
      lettersInk: clay ? "#8a2414" : "#c2341c",
      art: (
        <>
          {Array.from({ length: 13 }, (_, i) => -1300 + i * 260).map((x) => (
            <g key={x}>
              <Pic src={sheet} x={x} y={-97} w={260} h={195} />
              <Pic src={sheet} x={x} y={594} w={260} h={195} />
            </g>
          ))}
          <Rim d={hole} lines={[["#fff3da", 26], [clay ? "#a3203f" : "#d93f24", 18], ["#f6ac1c", 18, "0.1 27"], ["#fff3da", 5]]} />
          <rect x={92} y={476} width={206} height={76} rx={8} fill="#fff3da" stroke="#e09a1a" strokeWidth={3} />
        </>
      ),
    };
  },
  "poppy-press": (look) => {
    const [stock, ink] = by(look, "palette", { poppy: ["#efe9de", "#c94f10"], plum: ["#f4e7e5", "#6b2350"], leaf: ["#e8ecdf", "#2e5b3a"], ink: ["#e5e8ee", "#2f3b78"] }, "poppy") as [string, string];
    const cut = (grow: number) => wavy(195, 250, 126 + grow, 150 + grow, 14, 0.028);
    const poppies = [[poppyOpen, 246, 26, 150, 149, 14], [poppyFan, -22, 330, 142, 112, -28], [poppySide, 214, 600, 190, 143, -8], [poppyOpen, -36, 640, 150, 149, 40]] as const;
    return {
      method: "petals",
      stock,
      ink,
      button: ink,
      hole: cut(0),
      font: "Libre Caslon Display",
      words: 470,
      letters: [540, 58],
      art: (
        <>
          <Rim d={cut(12)} lines={[[`color-mix(in oklab, ${stock} 80%, #6b5a48)`, 2.6], ["#fff", 1.2]]} />
          <Rim d={cut(3)} lines={[[`color-mix(in oklab, ${stock} 70%, #6b5a48)`, 3], ["#fff", 1.4]]} />
          {poppies.map(([src, x, y, w, h, turn]) => (
            <g key={`${x}${y}`} transform={`rotate(${turn} ${x + w / 2} ${y + h / 2})`} className="cover-raised cover-pressed">
              <Ink src={src} x={x} y={y} w={w} h={h} fill={ink} />
              <image href={src} x={x} y={y} width={w} height={h} preserveAspectRatio="none" />
            </g>
          ))}
        </>
      ),
    };
  },
  "palace-doors": (look) => ({
    method: "doors",
    stock: by(look, "backdrop", { ivory: "#5c1524", rose: "#7d3445", midnight: "#10162c", emerald: "#0c2a21" }, "ivory"),
    ink: "#f0cf86",
    hole: FOIL,
    font: "DM Serif Display",
    words: 474,
    letters: [540, 54],
    art: (
      <>
        {/* Two carved leaves: raised panels in gold beading. */}
        {[18, 203].map((x) => (
          <g key={x} fill="none" stroke="#d6a94f">
            <rect x={x} y={18} width={169} height={744} rx={3} strokeWidth={2.4} />
            <rect x={x + 7} y={25} width={155} height={730} rx={2} strokeWidth={0.8} />
            <path d={`M${x + 84.5} 592C${x + 40} 616 ${x + 26} 660 ${x + 26} 734H${x + 143}C${x + 143} 660 ${x + 129} 616 ${x + 84.5} 592Z`} strokeWidth={1.6} fill="rgb(0 0 0 / 0.14)" />
            <circle cx={x + 84.5} cy={676} r={25} strokeWidth={1.2} />
            <path d={wavy(x + 84.5, 676, 16, 16, 8, 0.24)} strokeWidth={1.2} fill="rgb(214 169 79 / 0.3)" />
          </g>
        ))}
        <Rim d={FOIL} lines={[["#6d4413", 15], ["#d6a94f", 11], ["#fff0bf", 3.6, "0 8"], ["#8a5a1c", 1]]} />
        {[36, 354].map((x) => (
          <g key={x}>
            <path d={`M${x} -200V40`} stroke="#c9963e" strokeWidth={1.4} />
            <circle cx={x} cy={112} r={42} fill="#ffc36a" opacity={0.18} />
            <Pic src={palaceLamp} x={x - 27} y={34} w={54} h={99} />
          </g>
        ))}
        {/* The plate over the join, for the words. */}
        <path d="M92 446H298L312 460V546L298 560H92L78 546V460Z" fill="#260a12" stroke="#d6a94f" strokeWidth={2} />
        {/* The ring on each leaf. */}
        {[176, 214].map((x) => <circle key={x} cx={x} cy={600} r={10} fill="none" stroke="#e9c56c" strokeWidth={3.4} />)}
      </>
    ),
  }),
  "ran-poruwa": () => ({
    method: "drape",
    stock: "#5a0d12",
    ink: "#f3d58b",
    hole: PORUWA,
    font: "Cinzel",
    words: 446,
    letters: [512, 48],
    art: (
      <>
        {/* The folds of a stage curtain. */}
        {Array.from({ length: 86 }, (_, i) => -1500 + i * 40).map((x) => <path key={x} d={`M${x} -900V1700`} stroke={x % 80 ? "rgb(0 0 0 / 0.22)" : "rgb(255 170 130 / 0.09)"} strokeWidth={17} />)}
        <Rim d={PORUWA} lines={[["#3a0709", 9], ["#d9a94e", 3]]} />
        <image href={arch} x={-20} y={95} width={430} height={287} />
        <Pic src={ranLamp} x={-34} y={520} w={130} h={195} />
        <Pic src={ranLamp} x={294} y={520} w={130} h={195} />
        <Pic src={swan} x={66} y={556} w={136} h={136} />
        <Pic src={swan} x={188} y={556} w={136} h={136} flip />
      </>
    ),
  }),
  nelum: () => {
    const hole = circle(195, 246, 126);
    return {
      method: "sink",
      foot: true,
      stock: "#f4d3cb",
      ink: "#6b2438",
      button: "#9c4259",
      hole,
      font: "Pinyon Script",
      words: 428,
      letters: [494, 60],
      art: (
        <>
          <circle cx={195} cy={246} r={168} fill="#fff4e4" opacity={0.4} />
          <Rim d={hole} lines={[["#fffaf2", 12], ["#d9a86a", 1.4]]} />
          <path d={swell(604, 5, 150)} fill="#e9b9b4" />
          <path d={swell(668, 6, 190)} fill="#dfa5a6" />
          {[626, 652, 706, 738].map((y, i) => <path key={y} d={`M${-1400 + i * 37} ${y}H1800`} stroke="#fff" strokeOpacity={0.45} strokeWidth={1.4} strokeDasharray="70 130" strokeLinecap="round" />)}
          <Pic src={lotusLeaves} x={-18} y={506} w={426} h={284} />
          <Pic src={lotus} x={88} y={526} w={214} h={214} />
          <Pic src={butterfly} x={294} y={336} w={52} h={52} turn={-18} />
          <Pic src={butterfly} x={48} y={96} w={34} h={34} turn={24} />
        </>
      ),
    };
  },
  "mayura-raathri": () => ({
    method: "fan",
    stock: "#0b1430",
    ink: "#e6c581",
    hole: POINTED,
    font: "Italiana",
    words: 436,
    letters: [496, 52],
    art: (
      <>
        <Stars colour="#f4e7c8" />
        <Rim d={POINTED} lines={[["#1c2a58", 16], ["#d9b46a", 2.6], ["#f6e3b0", 5, "0 40"]]} />
        <Pic src={araliya} x={-34} y={-56} w={168} h={168} />
        <Pic src={araliya} x={256} y={-56} w={168} h={168} flip />
        <Pic src={tail} x={6} y={516} w={378} h={252} />
        <Pic src={peacock} x={105} y={566} w={180} h={180} />
      </>
    ),
  }),
  field: () => {
    const hole = circle(195, 232, 130);
    return {
      method: "wind",
      foot: true,
      stock: "#f3a63f",
      ink: "#4a2206",
      button: "#9a4a10",
      hole,
      font: "Field Lux",
      words: 424,
      letters: [492, 66],
      art: (
        <>
          <circle cx={195} cy={232} r={250} fill="#ffe09a" opacity={0.35} />
          <circle cx={195} cy={232} r={186} fill="#ffe9b8" opacity={0.45} />
          <Rim d={hole} lines={[["#fff3df", 9], ["#c8641c", 1.4]]} />
          {/* The ribbon from his hand, blown once round the sun. */}
          <path d="M236 620C330 590 376 500 352 372C330 250 372 150 300 92C230 40 110 52 66 140C40 196 44 262 66 312" fill="none" stroke="#c8641c" strokeWidth={13} strokeLinecap="round" />
          <path d="M236 618C330 588 374 498 350 370C328 250 370 150 299 90C230 38 110 50 65 138C39 194 43 260 65 310" fill="none" stroke="#ffcf73" strokeWidth={9} strokeLinecap="round" />
          <Ground src={fieldGrass} y={-66} />
          <Pic src={fieldCouple} x={104} y={542} w={150} h={200} />
        </>
      ),
    };
  },
  kite: () => ({
    method: "fly",
    foot: true,
    stock: "#2f78b8",
    ink: "#fff6e2",
    hole: KITE,
    font: "Kite Gloock",
    words: 462,
    letters: [522, 50],
    art: (
      <>
        {([[40, 110, 1], [330, 330, 0.8], [20, 420, 0.7], [-420, 180, 1.4], [620, 240, 1.3], [820, 90, 1]] as const).map(([x, y, size]) => (
          <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${size})`} d="M-52 14C-60-2-38-14-26-6C-20-26 12-26 16-6C32-16 56-4 48 14Z" fill="#fff" opacity={0.5} />
        ))}
        {/* The window is a kite too: its sticks, its bridle and the string down to his hand. */}
        <Rim d={KITE} lines={[["#d92f27", 15], ["#f8c63a", 9], ["#fff6e2", 1.4]]} />
        <path d="M195 420C262 432 366 470 336 552C312 606 196 566 143 596" fill="none" stroke="#fff6e2" strokeWidth={1.6} />
        {[[262, 438], [334, 490], [326, 566]].map(([x, y], i) => <path key={x} d="M0 0L-12-8V8ZM0 0L12-8V8Z" transform={`translate(${x} ${y}) rotate(${i * 34})`} fill={i % 2 ? "#d92f27" : "#f8c63a"} />)}
        <Pic src={kite} x={286} y={4} w={98} h={131} turn={10} />
        <Ground src={kiteGrass} y={-66} />
        <Pic src={kiteCouple} x={38} y={572} w={138} h={184} />
      </>
    ),
  }),
  bloom: () => {
    const petal = (grow: number, turn = 0) => wavy(195, 244, 122 + grow, 126 + grow, 5, 0.085, turn + 1.57, true);
    return {
      method: "blossom",
      foot: true,
      stock: "#10301a",
      ink: "#f3f07c",
      hole: petal(0),
      font: "Bloom Hanken",
      words: 446,
      letters: [510, 56],
      art: (
        <>
          {/* Five petals of a poppy stand round the window. */}
          {([[44, 0.5, "#e8683a"], [30, 0.2, "#f59a4e"], [15, 0, "#ffd08a"]] as const).map(([grow, turn, fill]) => (
            <path key={grow} d={`${petal(grow, turn)} ${petal(0)}`} fillRule="evenodd" fill={fill} className="cover-raised" />
          ))}
          <Ground src={bloomGroup} y={-58} />
        </>
      ),
    };
  },
  handa: () => {
    const hole = circle(195, 246, 132);
    return {
      method: "moon",
      stock: "#0a1526",
      ink: "#f5ecd6",
      hole,
      font: "Handa NSD",
      words: 452,
      letters: [512, 52],
      art: (
        <>
          <Stars colour="#f7f0df" />
          {[210, 178, 154].map((r, i) => <circle key={r} cx={195} cy={246} r={r} fill="none" stroke="#f5ecd6" strokeOpacity={0.05 + i * 0.05} strokeWidth={34 - i * 5} />)}
          <Rim d={hole} lines={[["#f5ecd6", 5], ["#cbb98c", 1.2]]} />
          <path d="M-1500 1700V704C-700 660-200 716 60 694C160 684 260 690 340 700C700 730 1200 670 1900 700V1700Z" fill="#050b16" />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M${150 - i * 14} ${724 + i * 11}h${90 + i * 28}`} stroke="#f5ecd6" strokeOpacity={0.5 - i * 0.1} strokeWidth={1.6} strokeLinecap="round" />)}
          <Pic src={handaCouple} x={86} y={566} w={218} h={143} />
        </>
      ),
    };
  },
  jambu: () => {
    // The window is the fruit itself.
    const hole = "M195 74C222 74 236 104 246 142C258 188 318 236 318 306C318 372 268 404 222 396C212 394 204 388 195 388C186 388 178 394 168 396C122 404 72 372 72 306C72 236 132 188 144 142C154 104 168 74 195 74Z";
    return {
      method: "slice",
      stock: "#fbf3e4",
      ink: "#9c1022",
      button: "#9c1022",
      hole,
      font: "Viaoda Libre",
      words: 470,
      letters: [534, 52],
      art: (
        <>
          <Rim d={hole} lines={[["#7d0a18", 17], ["#c3182d", 13], ["#f6b7b0", 2.4]]} />
          <path d="M195 74C192 52 198 34 210 18" fill="none" stroke="#6d8a3a" strokeWidth={8} strokeLinecap="round" />
          <Pic src={jambuLeaf} x={-14} y={8} w={112} h={124} turn={-12} />
          <Pic src={jambuPair} x={296} y={16} w={108} h={110} />
          <Pic src={jambuKiss} x={300} y={424} w={70} h={52} turn={16} />
          <Pic src={jambuHalf} x={-8} y={590} w={118} h={141} turn={-14} />
          <Pic src={jambuOne} x={296} y={560} w={90} h={180} turn={8} />
          <Pic src={jambuKiss} x={28} y={470} w={52} h={39} turn={-22} />
        </>
      ),
    };
  },
  cheers: (look) => {
    const palette = ["blush", "butter", "mint", "sky"].includes(look.palette ?? "") ? look.palette! : "blush";
    const [stock, ink] = { blush: ["#f7cfd6", "#6a1024"], butter: ["#f8e6ad", "#8a2414"], mint: ["#d3e6d3", "#17452f"], sky: ["#cfe0f1", "#1c2f63"] }[palette] as [string, string];
    const glass = (name: string) => CHEERS[`../presets/cheers/art/${name}-${palette}.webp`]!;
    // A coupe seen from the side: the bowl, wide enough for a name.
    const hole = "M66 112H324C324 236 286 320 195 330C104 320 66 236 66 112Z";
    return {
      method: "clink",
      stock,
      ink,
      button: ink,
      hole,
      font: "Imperial Script",
      words: 500,
      letters: [570, 66],
      art: (
        <>
          <Rim d={hole} lines={[[ink, 4], [stock, 1.4]]} />
          <path d="M195 332V424M140 432Q195 412 250 432Z" fill={ink} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
          {([[120, 84, 5], [176, 62, 3.5], [214, 86, 6], [262, 58, 4], [152, 40, 2.6], [238, 34, 3]] as const).map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="none" stroke={ink} strokeWidth={1.5} />)}
          <Pic src={glass("wine")} x={-10} y={380} w={92} h={170} />
          <Pic src={glass("thambili")} x={306} y={372} w={96} h={165} />
          <Pic src={glass("clink")} x={96} y={598} w={198} h={136} />
          <Pic src={glass("tea")} x={316} y={620} w={96} h={120} />
        </>
      ),
    };
  },
  bow: () => {
    const frill = (grow: number, waves: number) => wavy(195, 288, 118 + grow, 126 + grow, waves, grow ? 0.03 : 0);
    return {
      method: "unwrap",
      stock: "#f9dbe1",
      ink: "#a53a60",
      button: "#a53a60",
      hole: frill(0, 24),
      font: "Petit Formal Script",
      words: 494,
      letters: [548, 42],
      art: (
        <>
          {Array.from({ length: 62 }, (_, i) => -1500 + i * 56).map((x) => <path key={x} d={`M${x} -900V1700`} stroke="#f4bccb" strokeWidth={26} opacity={0.7} />)}
          <path d="M-1500 134H1900" stroke="#ee8fab" strokeWidth={30} />
          <path d={`${frill(26, 26)} ${frill(0, 24)}`} fillRule="evenodd" fill="#fff6ee" className="cover-raised" />
          <Rim d={frill(9, 26)} lines={[["#f0a9bd", 1.6, "0.1 5"]]} />
          <Pic src={bow} x={92} y={44} w={206} h={205} />
          <Pic src={bowCake} x={122} y={578} w={146} h={141} />
          <rect x={78} y={468} width={234} height={100} rx={50} fill="#fff6ee" opacity={0.9} />
        </>
      ),
    };
  },
  "little-racer": () => {
    const hole = circle(195, 238, 112);
    return {
      method: "tow",
      stock: "#f7f0df",
      ink: "#24365c",
      button: "#cf2b20",
      hole,
      font: "Shrikhand",
      words: 432,
      letters: [490, 48],
      lettersInk: "#cf2b20",
      art: (
        <>
          {[0, 754].map((y) => Array.from({ length: 131 }, (_, i) => -1500 + i * 26).map((x, i) => <path key={`${x}${y}`} d={`M${x} ${y + (i % 2) * 13}h26v13h-26Z`} fill="#24365c" />))}
          {/* The window is one of its wheels. */}
          <Rim d={circle(195, 238, 128)} lines={[["#1d2230", 32]]} />
          <Rim d={circle(195, 238, 143)} lines={[["#3a4152", 5, "2 13"]]} />
          <Rim d={hole} lines={[["#fffaf0", 13], ["#cf2b20", 3]]} />
          <path d="M-1500 672H1900" stroke="#24365c" strokeWidth={3} strokeDasharray="26 20" />
          <g className="cover-car"><Pic src={car} x={76} y={532} w={238} h={136} /></g>
        </>
      ),
    };
  },
};

export const coverFor = (card: Pick<Card, "preset" | "look">): Cover => COVERS[card.preset](card.look);

/** The first letter as it is read, so a Sinhala letter keeps its vowel sign. */
function initial(name: string) {
  const [first] = new Intl.Segmenter("si", { granularity: "grapheme" }).segment(name.trim());
  return first?.segment.toUpperCase() ?? "";
}

/** The whole sheet. A cover that opens in pieces draws it once for each and shows a part of it (`guest-cover.css`). */
export function CoverSheet({ card, words }: { card: Card; words: string }) {
  const id = useId();
  const { stock, ink, hole, weave, font, words: wordsY, letters: [y, size], lettersInk, foot, art } = coverFor(card);
  const two = card.name2.trim() !== "";
  const name = card.name1.trim().toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  const letters = two ? `${initial(card.name1)} & ${initial(card.name2)}` : name;
  return (
    <svg viewBox="0 0 390 780" preserveAspectRatio={foot ? "xMidYMax" : undefined} className="guest-sheet">
      {weave ? (
        <defs>
          <pattern id={id} width={weave[1]} height={weave[1]} patternUnits="userSpaceOnUse">
            <rect width={weave[1]} height={weave[1]} fill={stock} />
            <image href={weave[0]} width={weave[1]} height={weave[1]} opacity={weave[2]} style={{ mixBlendMode: "multiply" }} />
          </pattern>
        </defs>
      ) : null}
      {/* The sheet's thickness throws a shadow into the hole. */}
      {[24, 15, 8].map((width) => <path key={width} d={hole} fill="none" stroke="#120c05" strokeOpacity={0.14} strokeWidth={width} />)}
      <path d={`M-3000-3000H3390V3780H-3000Z ${hole}`} fillRule="evenodd" fill={weave ? `url(#${id})` : stock} />
      {art}
      <text x={195} y={wordsY} fill={ink} fontSize={17} className="guest-invited">{words}</text>
      <text x={195} y={y} fill={lettersInk ?? ink} fontSize={two ? size : Math.min(size, 380 / Math.max(name.length, 1))} style={{ fontFamily: `"${font}", "Abhaya Libre", "Noto Serif Sinhala", serif` }} className="guest-letters">{letters}</text>
    </svg>
  );
}
