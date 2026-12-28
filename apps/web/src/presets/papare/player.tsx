import type { CSSProperties, SVGProps } from "react";

import "./player.css";

type Place = Pick<SVGProps<SVGSVGElement>, "x" | "y" | "width" | "height">;

/** The mouth of the trumpet, seen straight on: a circle of 100 round 0, 0. */
export const BELL = "rotate(-48) scale(0.34 1)";
export function BellMouth({ className, pose, ...place }: Place & { className?: string; pose?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className="pp-figure" {...place}>
      <g className={className} transform={pose}>
        <circle r={100} className="pp-gold-deep" />
        <circle r={96} className="pp-gold-lit" />
        <circle r={86} className="pp-gold" />
        <circle r={75} className="pp-gold-deep" />
        <circle r={67} className="pp-throat" />
      </g>
    </svg>
  );
}

/** Where the bell's middle is on the drawing. */
const BELL_AT = { x: 299.2, y: 28.5 };

/** What comes out of it: paper streamers, thrown up and to both sides. */
const STREAMERS = [
  ["M299 28C270-4 296-22 262-42S232-70 206-60", "pp-pink"],
  ["M299 28C296-10 322-14 304-44S318-84 296-104", "pp-white"],
  ["M299 28C330 8 322-22 352-28S366-66 392-70", "pp-sky"],
  ["M299 28C336 30 340 4 366 14S396 0 420 8", "pp-pink"],
  ["M299 28C280 14 268 22 250 4S222 2 206-14", "pp-lime"],
  ["M299 28C314-2 340-14 332-44S352-78 350-100", "pp-lime"],
] as const;
const PAPER = [[238, -84, 20, "pp-white"], [268, -92, 60, "pp-sky"], [324, -72, 10, "pp-pink"], [378, -40, 35, "pp-white"], [220, -38, 70, "pp-sky"], [382, 44, 15, "pp-lime"], [196, 14, 40, "pp-pink"], [340, 60, 80, "pp-white"]] as const;

const FACE = "M104 48C116 60 121 76 120 90C120 95 122 99 126 104L138 119C142 124 138 128 131 128C130 132 137 134 137 141C137 148 130 148 127 151C125 157 123 159 123 163C126 168 127 176 120 182C112 188 100 187 92 184C89 200 92 220 104 250L26 256C42 224 42 192 36 168C22 130 28 78 60 54Z";

/** Laid over `Player`, on the same drawing. */
export const Blast = () => (
  <svg viewBox="-20 -110 430 450" className="pp-figure">
    <g className="pp-streamers">{STREAMERS.map(([d, colour]) => <path key={d} d={d} pathLength={1} className={colour} />)}</g>
    <g className="pp-paper">
      {PAPER.map(([x, y, turn, colour]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <rect x={-5} y={-3.5} width={10} height={7} className={colour} style={{ "--home": `${(BELL_AT.x - x) * 0.8}px ${(BELL_AT.y - y) * 0.8}px` } as CSSProperties} />
        </g>
      ))}
    </g>
  </svg>
);

/** A papare man: straw hat, loud shirt, cheeks full of air. */
export function Player() {
  return (
    <svg viewBox="-20 -110 430 450" className="pp-figure">
      {/* The far arm, holding the trumpet from below */}
      <path d="M240 262C246 220 240 176 232 158" className="pp-far-arm" />
      <path d="M170 330C206 318 232 296 241 262" className="pp-far-sleeve" />
      {/* Shirt */}
      <path d="M-60 400C-64 316-20 282 46 266L122 262C176 274 206 312 210 400Z" className="pp-shirt" />
      <path d="M122 262C176 274 206 312 210 400H150C156 340 146 296 122 262Z" className="pp-shirt-dark" />
      {/* Head, thrown back */}
      <g transform="translate(41 72) rotate(-16 63 212)">
        <path d={FACE} className="pp-skin" />
        <path d="M92 184C80 181 72 173 68 165C72 190 78 212 98 226C91 210 90 198 92 184Z" className="pp-skin-dark" />
        <path d="M40 58C24 86 24 130 38 164C50 164 55 150 57 136C64 130 68 124 67 110L72 84L106 66Z" className="pp-hair" />
        <path d="M124 128C112 118 104 126 106 132C114 136 124 134 130 130Z" className="pp-hair" />
        <circle cx={102} cy={149} r={25} className="pp-cheek pp-puff" />
        <circle cx={98} cy={146} r={13} className="pp-blush" />
        <ellipse cx={61} cy={118} rx={9} ry={14} className="pp-skin" />
        <path d="M57 112C64 108 66 116 61 121" className="pp-line" />
        <path d="M92 101C98 92 110 92 115 100" className="pp-line" />
        <path d="M88 82C96 73 110 73 117 81" className="pp-brow" />
        {/* Straw hat, its band in stripes */}
        <path d="M44 48C40 10 54-10 84-10S122 8 118 44Z" className="pp-straw" />
        <path d="M43 38C68 48 98 46 119 32L118 52C96 64 66 66 44 58Z" className="pp-pink" />
        <path d="M54 5C74 13 96 12 112 4M48 20C72 29 98 27 117 17" className="pp-weave" />
        <path d="M-2 74C8 50 40 58 80 54S150 28 164 40C170 58 128 68 88 74S8 92-2 74Z" className="pp-straw" />
        <path d="M6 76C40 78 120 66 156 46" className="pp-weave" />
      </g>
      {/* Collar and flowers */}
      <path d="M44 268C70 292 104 292 124 262L150 296L112 326L86 300L54 326L22 288Z" className="pp-shirt-lit" />
      {[[10, 318, 20], [-4, 356, 60], [52, 352, 10], [104, 350, 40], [156, 330, 70], [180, 372, 0]].map(([x, y, a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
          {[0, 72, 144, 216, 288].map((t) => <ellipse key={t} cy={-9} rx={6.500} ry={9} className="pp-flower" transform={`rotate(${t})`} />)}
          <circle r={4} className="pp-pink" />
        </g>
      ))}
      {/* The trumpet, along the line from his lips */}
      <g className="pp-trumpet" transform="translate(152 192) rotate(-48) scale(1.1)">
        <path d="M44 0V30C44 42 50 44 60 44H122C134 44 138 38 138 26V0" className="pp-tube" />
        <path d="M4 0H150" className="pp-tube" />
        <path d="M-6-8C2-7 6-4 12-3V3C6 4 2 7-6 8Z" className="pp-gold-lit" />
        <path d="M112-7C150-7 178-14 200-56V56C178 14 150 7 112 7Z" className="pp-gold" />
        <path d="M112 1C150 1 178 6 200 34V56C178 14 150 7 112 7Z" className="pp-gold-deep" />
        <path d="M120-3C152-4 174-9 192-34" className="pp-glint" />
        {[70, 88, 106].map((x) => (
          <g key={x}>
            <rect x={x - 7} y={-20} width={14} height={62} rx={4} className="pp-gold-lit" />
            <rect x={x - 7} y={26} width={14} height={16} rx={4} className="pp-gold-deep" />
            <path d={`M${x} -20V-30`} className="pp-tube" />
            <rect x={x - 7} y={-36} width={14} height={7} rx={3} className="pp-white" />
          </g>
        ))}
      </g>
      {/* The near arm, and his fingers on the valves */}
      <path d="M190 312C210 276 214 232 210 186" className="pp-arm" />
      <path d="M20 330C70 384 150 376 188 312" className="pp-sleeve" />
      <path d="M196 200C186 184 188 164 200 154L222 146C234 156 236 176 228 196Z" className="pp-skin" />
      <path d="M204 162L190 134M214 156L202 122M224 152L215 110" className="pp-finger" />
      <path d="M207 166L198 146M218 160L210 138" className="pp-line-soft" />
      <path d="M170 290L218 306" className="pp-cuff" />
    </svg>
  );
}
