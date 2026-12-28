import type { SVGProps } from "react";

import "./couple.css";

/*
 * A Nilame and a Kandyan Lamissi in cut paper, forehead to forehead. Both are drawn facing right in the same box; she is
 * turned round to face him. The colours are in couple.css.
 */
export const BOX = { w: 260, h: 400 };
const VIEW = "-100 -40 260 400";
type Place = Pick<SVGProps<SVGSVGElement>, "x" | "y" | "width" | "height">;

const FACE = "M108 56C117 64 121 76 120 90C120 95 122 100 126 106L138 123C141 128 137 131 130 131C129 134 134 136 133 140C132 143 128 143 126 144C131 146 132 150 129 154C127 157 123 158 123 161C126 167 127 175 120 181C112 188 100 187 92 183C89 198 92 214 104 230L34 238C46 212 42 190 36 168C22 130 28 78 60 58Z";

/** A curl of liyawela, the vine Kandyan smiths and embroiderers draw. */
const Curl = ({ at, turn = 0, size = 1 }: { at: [number, number]; turn?: number; size?: number }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${turn}) scale(${size})`}>
    <path className="gd-thread" d="M-14 8C-14-6 4-12 10-1C13 7 2 12-1 5C-2 1 3-1 5 2" />
    <path className="gd-gold" d="M-14 8C-20 4-21-3-17-8C-12-4-11 3-14 8ZM9-4C9-11 14-15 20-14C20-7 16-3 9-4Z" />
  </g>
);

export function Nilame(place: Place) {
  return (
    <svg viewBox={VIEW} className="gd-figure" {...place}>
      {/* The jacket: velvet, open over a white shirt, with sleeves that stand up off the shoulder. */}
      <path className="gd-shirt" d="M20 240C44 226 86 222 108 228C136 252 142 300 142 420H-40Z" />
      <path className="gd-velvet" d="M38 228C6 236-24 248-40 280L-44 420H92C94 340 84 276 58 236Z" />
      <path className="gd-velvet" d="M104 228C130 244 148 290 152 420H172V300C162 262 138 238 104 228Z" />
      <path className="gd-hem" d="M38 228C70 262 90 330 90 420M104 228C134 262 148 320 150 420" />
      <path className="gd-stitch" d="M26 236C58 268 78 332 78 420" />
      <path className="gd-velvet-lit" d="M2 238C-46 214-96 236-108 288C-114 336-92 372-54 384C-22 376 2 344 10 304C14 276 12 252 2 238Z" />
      <path className="gd-hem" d="M2 238C12 252 14 276 10 304C2 344-22 376-54 384" />
      <path className="gd-stitch" d="M-10 244C-2 262-2 284-6 304C-14 336-30 358-56 368" />
      <circle className="gd-gold" cx={-54} cy={302} r={27} />
      <circle className="gd-velvet" cx={-54} cy={302} r={21} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} className="gd-gold" d="M0-5C-5-10-5-15 0-19C5-15 5-10 0-5Z" transform={`translate(-54 302) rotate(${a})`} />)}
      <Curl at={[-52, 256]} turn={-10} size={0.9} />
      <Curl at={[-24, 284]} turn={70} size={0.8} />
      <Curl at={[-78, 344]} turn={200} size={0.9} />
      <Curl at={[-36, 344]} turn={120} size={0.8} />
      {[272, 304, 336].map((y, i) => <Curl key={y} at={[46 + i * 6, y]} turn={60} size={0.78} />)}
      {/* Shirt frill and the chain with its padakkama */}
      <path className="gd-chain" d="M58 234C70 272 96 296 118 300C128 284 126 254 106 230" />
      <circle className="gd-gold" cx={118} cy={308} r={14} />
      <circle className="gd-gem" cx={118} cy={308} r={6} />
      <path className="gd-skin" d={FACE} />
      <path className="gd-shade" d="M92 183C80 180 72 172 68 164C74 190 78 210 98 222C91 208 90 196 92 183Z" />
      <path className="gd-shirt" d="M32 238C40 222 44 216 45 208C62 226 88 228 98 219C100 226 106 232 110 236C84 250 54 250 32 238Z" />
      <path className="gd-stitch" d="M44 220C62 236 88 238 101 230" />
      {/* Hair, beard, ear */}
      <path className="gd-hair" d="M38 60C24 88 24 130 38 164C48 166 54 152 56 138C64 134 68 126 68 112L74 86L112 66L104 44Z" />
      <path className="gd-hair" d="M66 104C68 124 78 140 94 142C108 142 118 134 129 133L134 139C124 141 117 143 114 148C115 155 121 158 123 161C127 168 127 176 120 182C108 190 88 186 76 172C66 158 62 132 66 104Z" />
      <path className="gd-lip" d="M133 140C128 142 122 142 117 145C122 149 130 149 129 154C122 154 117 151 114 147" />
      <ellipse className="gd-skin" cx={62} cy={118} rx={9} ry={14} />
      <path className="gd-line" d="M58 112C64 108 67 116 62 121" />
      <path className="gd-line" d="M94 103C100 110 112 109 117 101" />
      <path className="gd-brow" d="M90 85C98 78 111 79 118 87" />
      {/* The four-cornered hat: a stiff embroidered brim, the velvet crown over it, and the gold tree on top */}
      <path className="gd-gold" d="M68 10V-14M68-2C58-4 54-12 57-19C65-17 69-11 68-2ZM68-2C78-4 82-12 79-19C71-17 67-11 68-2ZM68-14C62-21 63-29 68-34C73-29 74-21 68-14Z" stroke="var(--gd-gold)" strokeWidth={3} />
      <path className="gd-velvet-lit" d="M-6 32C20 2 116-6 154 18C128 44 28 56-6 32Z" />
      <path className="gd-velvet" d="M-6 32C28 56 128 44 154 18C150 40 138 58 122 68C88 78 44 82 22 72C8 62-2 48-6 32Z" />
      <path className="gd-hem" d="M-6 32C28 56 128 44 154 18M22 72C44 82 88 78 122 68" />
      {[[20, 56, 8], [50, 63, 2], [81, 61, -6], [111, 52, -14]].map(([x, y, a]) => <Curl key={x} at={[x!, y!]} turn={a!} size={0.62} />)}
      <path className="gd-stitch" d="M14 26C42 10 104 4 132 18" />
    </svg>
  );
}

const Bloom = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} className="gd-petal" cx={0} cy={-r * 0.62} rx={r * 0.46} ry={r * 0.66} transform={`rotate(${a})`} />)}
    <circle className="gd-gold" r={r * 0.3} />
  </g>
);

/** Necklaces, the shortest first: how far down each hangs. */
const STRANDS = [232, 246, 262, 280, 300, 322, 346];

export function Lamissi(place: Place) {
  return (
    <svg viewBox={VIEW} className="gd-figure" {...place}>
      <g transform="translate(60 0) scale(-1 1)">
        {/* The osariya: a white blouse with a gathered sleeve, and the fall over the shoulder */}
        <path className="gd-silk" d="M34 230C4 238-22 252-38 286L-46 420H160C158 330 142 262 106 228Z" />
        <path className="gd-skin" d="M40 226C30 248 40 278 72 290C104 284 116 256 106 226Z" />
        <path className="gd-silk-lit" d="M0 238C-42 226-78 250-84 294C-84 332-62 352-34 358C-6 346 10 316 12 284C12 264 8 248 0 238Z" />
        <path className="gd-fold" d="M-6 246C-34 252-60 280-66 330M2 262C-20 274-38 304-42 350M8 286C-2 304-16 330-22 350" />
        <path className="gd-border" d="M-84 298C-83 334-62 352-34 358L-38 372C-68 366-96 344-96 304Z" />
        <path className="gd-silk-lit" d="M42 226C22 280 6 340 2 420H64C58 350 62 300 78 292C52 284 40 256 42 226Z" />
        <path className="gd-border" d="M42 226C40 256 52 284 78 292C64 300 58 350 64 420H52C46 350 50 306 62 298C44 288 30 262 36 230Z" />
        <path className="gd-fold" d="M34 262C26 310 20 360 20 420M44 288C38 330 36 372 36 420" />
        {[[-50, 288], [-26, 310], [-56, 316], [18, 330], [28, 376], [10, 390], [100, 330], [124, 372], [92, 388], [138, 326]].map(([x, y]) => <path key={x} className="gd-gold" d="M0-6L2-2L6 0L2 2L0 6L-2 2L-6 0L-2-2Z" transform={`translate(${x} ${y})`} />)}
        <path className="gd-skin" d={FACE} />
        <path className="gd-shade" d="M92 183C80 180 72 172 68 164C74 190 78 210 100 226C91 210 90 196 92 183Z" />
        {/* Seven necklaces */}
        {STRANDS.map((low, i) => <path key={low} className={i % 2 ? "gd-chain" : "gd-beads"} d={`M${44 - i * 1.5} ${204 + i * 4}C${50 + i} ${low} ${94 + i * 2} ${low} ${95 + i * 2.5} ${204 + i * 3}`} />)}
        {[[72, 229, 6], [74, 262, 8], [76, 304, 12]].map(([x, y, r]) => (
          <g key={y}>
            <circle className="gd-gold" cx={x} cy={y} r={r} />
            <circle className="gd-gem" cx={x} cy={y} r={r! * 0.45} />
          </g>
        ))}
        {/* Hair parted in the middle, drawn back to a low konde wound with flowers */}
        <path className="gd-hair" d="M112 62C98 34 56 30 34 60C16 88 18 130 34 160C48 166 58 148 62 130C70 104 90 88 118 80C118 74 116 68 112 62Z" />
        <circle className="gd-hair" cx={18} cy={160} r={37} />
        {Array.from({ length: 11 }, (_, i) => {
          const a = (i / 11) * Math.PI * 2;
          return <Bloom key={i} x={18 + Math.cos(a) * 33} y={160 + Math.sin(a) * 33} r={11} />;
        })}
        <circle className="gd-gold" cx={18} cy={160} r={15} />
        <circle className="gd-hair" cx={18} cy={160} r={10} />
        <circle className="gd-gold" cx={18} cy={160} r={5} />
        {/* The nalalpatiya along the hairline, and the sun and moon above it */}
        <path className="gd-band" d="M119 76C92 84 70 104 63 132" />
        <path className="gd-drops" d="M120 83C96 91 76 109 69 134" />
        <path className="gd-gold" d="M112 70C118 67 124 72 123 78C122 84 118 88 115 90C110 86 107 76 112 70Z" />
        <circle className="gd-gem" cx={116} cy={77} r={3.2} />
        <circle className="gd-gold" cx={74} cy={62} r={12} />
        <circle className="gd-gem" cx={74} cy={62} r={5} />
        <ellipse className="gd-skin" cx={62} cy={142} rx={7} ry={11} />
        <circle className="gd-gold" cx={63} cy={152} r={6} />
        <path className="gd-gold" d="M55 170C55 160 71 160 71 170L74 174H52Z" />
        <path className="gd-drops" d="M54 178H73" />
        <path className="gd-line" d="M94 111C100 118 112 117 117 109M96 114L91 118M101 117L98 122" />
        <path className="gd-brow" d="M91 99C97 93 107 92 114 96" />
        <path className="gd-rouge" d="M133 140C128 141 123 141 118 143C122 150 129 151 129 154C122 155 117 150 115 144" />
      </g>
    </svg>
  );
}
