import type { SVGProps } from "react";

import "./pour.css";

type Place = Pick<SVGProps<SVGSVGElement>, "x" | "y" | "width" | "height">;

/** The golden kendi, standing. Its spout's lip is at 8, 66 in a box of 200 by 220. */
export const KENDI = { w: 200, h: 220 };
/** How far it leans to pour, round its lip. */
export const TILT = -42;
export function Kendi({ tilt, ...place }: Place & { tilt?: "poured" | "tips" }) {
  return (
    <svg viewBox="0 0 200 220" className="rp-figure" {...place}>
      <g transform={tilt === "poured" ? `rotate(${TILT} 8 66)` : undefined} className={tilt === "tips" ? "rp-tips" : undefined}>
      {/* Spout: out of the belly, down, and up again like a hansa's neck */}
      <path className="rp-spout" d="M74 134C46 146 34 124 36 102C37 84 30 72 14 68" />
      <path className="rp-spout-lit" d="M70 130C50 138 41 120 42 102C43 86 34 72 18 67" />
      <path className="rp-gold" d="M4 60C10 54 20 56 24 64L16 78C8 78 2 70 4 60Z" />
      {/* Handle */}
      <path className="rp-spout" d="M136 62C176 52 190 88 176 116C168 132 156 140 146 142" />
      <path className="rp-gold" d="M150 40C160 38 166 46 160 54C168 54 172 62 164 68C154 68 148 60 150 40Z" />
      {/* Foot, belly, neck, lid */}
      <path className="rp-gold-deep" d="M86 190H138L150 212H74Z" />
      <path className="rp-gold" d="M66 206H158V216H66Z" />
      <path className="rp-gold" d="M112 88C160 88 172 122 162 152C154 178 134 192 112 192C90 192 70 178 62 152C52 122 64 88 112 88Z" />
      <path className="rp-gold-deep" d="M162 152C154 178 134 192 112 192C104 192 96 190 89 186C122 184 146 160 150 106C166 118 168 134 162 152Z" />
      <path className="rp-gold" d="M92 92C98 78 98 66 90 54H134C126 66 126 78 132 92Z" />
      <path className="rp-gold-deep" d="M118 54H134C126 66 126 78 132 92H118C122 78 122 66 118 54Z" />
      <path className="rp-gold" d="M82 44H142V56H82Z" />
      <path className="rp-gold" d="M90 44C92 28 104 24 112 8C120 24 132 28 134 44Z" />
      <circle className="rp-gem" cx={112} cy={33} r={4.500} />
      {/* The carving: a band of petals round the belly */}
      <path className="rp-cut" d="M60 122C90 132 136 132 165 120M64 156C92 168 134 168 160 156" />
      {[76, 94, 112, 130, 148].map((x, i) => <path key={x} className="rp-cut-fill" d="M0-11C7-5 7 5 0 11C-7 5-7-5 0-11Z" transform={`translate(${x} ${[142, 145, 146, 145, 141][i]}) rotate(${(i - 2) * -6})`} />)}
      <path className="rp-cut" d="M94 82H130M97 74H127" />
      </g>
    </svg>
  );
}

/** Both hands, their little fingers tied. The fingers meet at 195, 62 in a box of 390 by 150. */
export const HANDS = { w: 390, h: 170 };
export function Hands(place: Place) {
  return (
    <svg viewBox="0 0 390 170" className="rp-figure" {...place}>
      {/* His, from the left, in an embroidered velvet sleeve */}
      <g>
        <path className="rp-his-thumb" d="M112 82C128 92 142 104 150 120" />
        <path className="rp-his" d="M70 20C98 12 128 22 148 38C158 48 156 66 148 78C130 96 96 98 68 88Z" />
        <path className="rp-his-finger" d="M138 76C152 86 160 94 164 104" />
        <path className="rp-his-finger" d="M146 64C160 74 170 82 176 92" />
        <path className="rp-his-finger" d="M148 46C166 48 184 54 204 62" />
        <path className="rp-nail" d="M203 57C209 59 212 63 210 67C206 68 201 66 200 63Z" />
        <path className="rp-knuckle" d="M140 74C146 72 149 69 151 65M150 58C155 57 157 54 157 51" />
        <path className="rp-velvet" d="M-300-22L56-2C66 30 66 74 54 108L-300 120Z" />
        <path className="rp-gold" d="M48-6C80 6 80 100 46 114L34 111C62 92 62 14 36-6Z" />
        <path className="rp-bead" d="M22-4C44 22 44 86 20 110" />
        {[14, 52, 90].map((y) => <path key={y} className="rp-gold" d="M0-13C5-5 5-5 13 0C5 5 5 5 0 13C-5 5-5 5-13 0C-5-5-5-5 0-13Z" transform={`translate(4 ${y})`} />)}
      </g>
      {/* Hers, from the right, in gold bangles */}
      <g>
        <path className="rp-hers-thumb" d="M282 82C268 92 256 104 248 118" />
        <path className="rp-hers" d="M322 22C294 16 266 26 248 42C238 52 240 68 248 78C266 94 298 96 324 86Z" />
        <path className="rp-hers-finger" d="M256 78C244 88 236 96 232 106" />
        <path className="rp-hers-finger" d="M248 66C234 76 224 84 218 94" />
        <path className="rp-hers-finger" d="M246 48C228 50 210 56 192 66" />
        <path className="rp-paint" d="M193 60C186 63 183 67 185 71C190 72 195 70 197 67Z" />
        <path className="rp-ring" d="M226 47C230 52 232 57 231 62" />
        <path className="rp-hers" d="M318 22L450 6V108L318 88Z" />
        {[330, 344, 358, 374].map((x, i) => <path key={x} className={i % 2 ? "rp-bangle-red" : "rp-bangle"} d={`M${x} ${17 - i}C${x + 12} 40 ${x + 12} 70 ${x} ${92 + i}`} />)}
        <path className="rp-silk" d="M392 0L700-14V130L392 104C402 74 402 32 392 0Z" />
        <path className="rp-gold" d="M392 0C404 32 404 74 392 104L382 101C392 74 392 32 382 2Z" />
      </g>
      {/* The thread, wound round both little fingers, and its ends */}
      <path className="rp-thread" d="M190 50C188 58 188 70 191 78M196 48C194 58 194 70 197 79M202 49C200 58 200 70 203 78" />
      <path className="rp-thread" d="M191 78C184 96 190 112 180 132M203 78C208 92 200 108 208 124" />
    </svg>
  );
}

/** The bowl the water falls into. */
export const BOWL = { w: 170, h: 80 };
export function Bowl(place: Place) {
  return (
    <svg viewBox="0 0 170 80" className="rp-figure" {...place}>
      <ellipse className="rp-gold-deep" cx={85} cy={14} rx={82} ry={11} />
      <ellipse className="rp-water-lit" cx={85} cy={15} rx={70} ry={7} />
      <path className="rp-gold" d="M3 14C6 26 40 27 85 27S164 26 167 14C166 48 138 66 110 68H60C32 66 4 48 3 14Z" />
      <path className="rp-gold" d="M54 66H116L126 80H44Z" />
      <path className="rp-cut" d="M16 40C50 50 120 50 154 40" />
      {[42, 64, 85, 106, 128].map((x) => <path key={x} className="rp-cut-fill" d="M0-7C5-3 5 3 0 7C-5 3-5-3 0-7Z" transform={`translate(${x} 57)`} />)}
    </svg>
  );
}
