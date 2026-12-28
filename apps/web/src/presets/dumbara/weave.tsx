import { useLayoutEffect, useState } from "react";

/*
 * Everything on this card is one cloth: letters, beasts and borders are stitches on the same grid, as on a Dumbara mat,
 * where the pattern is lifted thread by thread. A stitch is one unit wide; the colours are the dyes in dumbara.css.
 */

type Dye = "k" | "c" | "r" | "y";
/** One stitch, a little narrower than its place, so the thread beside it shows. */
const stitch = (x: number, y: number) => `M${x + 0.04} ${y + 0.12}h.92v.76h-.92z`;

const BIRD = ["....##.......", "...####......", "..##.##......", "....###......", "....###....#.", "...#####..##.", "..##########.", "..#########..", "...#######...", ".....#.#.....", "....##.##...."];
const ELEPHANT = [".....#######.....", "..############...", ".##############..", "##.############..", "#..#############.", "#.##############.", "#..#############.", "##.############.#", ".#.############.#", "...###..##.###...", "...###..##.###...", "...###..##.###..."];
const has = (beast: readonly string[], x: number, y: number) => beast[y]?.[x] === "#";
const mod = (n: number, by: number) => ((n % by) + by) % by;

/** Lozenges in rings, a coloured heart in each. */
function lozenge(x: number, y: number, size: number): Dye {
  const half = size / 2;
  const d = Math.abs(mod(x, size) + 0.5 - half) + Math.abs(mod(y, size) + 0.5 - half);
  if (d < 2) return "y";
  if (d < 4) return "r";
  return Math.floor(d / 2) % 2 ? "k" : "c";
}
const chevron = (x: number, y: number): Dye => (mod(Math.abs(mod(x, 12) + 0.5 - 6) + y, 4) < 2 ? "k" : "c");
/** A stripe on either side of a band. */
const line = (y: number): Dye => (["k", "k", "c", "r", "c", "k", "k"] as const)[y] ?? "c";

/** Bands of the cloth: how many threads high each is, how many stitches it repeats after, and which dye each stitch is. */
const BANDS = {
  line: { rows: 7, every: 2, dye: (_: number, y: number) => line(y) },
  chevron: { rows: 8, every: 12, dye: chevron },
  lozenge: { rows: 26, every: 26, dye: (x: number, y: number) => lozenge(x, y, 26) },
  small: { rows: 12, every: 12, dye: (x: number, y: number) => lozenge(x, y, 12) },
  teeth: { rows: 4, every: 8, dye: (x: number, y: number): Dye => (Math.abs(mod(x, 8) + 0.5 - 4) < y + 0.6 ? "k" : "c") },
  birds: {
    rows: 15,
    every: 39,
    dye: (x: number, y: number): Dye => {
      if (has(BIRD, x - 3, y - 2) || has(BIRD, 12 - (x - 23), y - 2)) return "k";
      // Between two that face each other, a flower.
      const d = Math.abs(x + 0.5 - 19.5) + Math.abs(y + 0.5 - 7.5);
      return d < 2 ? "y" : d < 4 ? "r" : "c";
    },
  },
  elephants: {
    rows: 16,
    every: 26,
    dye: (x: number, y: number): Dye => {
      if (has(ELEPHANT, x - 2, y - 2)) return x > 8 && x < 14 && y > 3 && y < 8 ? ((x + y) % 2 ? "r" : "y") : "k";
      const d = Math.abs(x + 0.5 - 22.5) + Math.abs(y + 0.5 - 8);
      return d < 2 ? "y" : d < 4 ? "r" : "c";
    },
  },
} as const;
export type Band = keyof typeof BANDS;

const DRAWN = Object.fromEntries(
  Object.entries(BANDS).map(([name, { rows, every, dye }]) => {
    const threads: Record<Dye, string> = { k: "", c: "", r: "", y: "" };
    for (let y = 0; y < rows; y++) for (let x = 0; x < every; x++) threads[dye(x, y)] += stitch(x, y);
    return [name, threads];
  }),
) as Record<Band, Record<Dye, string>>;

export const threadsOf = (bands: readonly Band[]) => bands.reduce((sum, band) => sum + BANDS[band].rows, 0);

/** Bands one under another, `columns` stitches wide and centred. Drawn in stitches: place it with a viewBox or a transform. */
export function Bands({ bands, columns, id }: { bands: readonly Band[]; columns: number; id: string }) {
  let top = 0;
  return bands.map((band, i) => {
    const { rows, every } = BANDS[band];
    const y = top;
    top += rows;
    const key = `${id}${i}`;
    return (
      <g key={key} transform={`translate(0 ${y})`}>
        <pattern id={key} width={every} height={rows} patternUnits="userSpaceOnUse" x={columns / 2 - every / 2}>
          <rect width={every} height={rows} className="dm-ground" />
          {(["k", "c", "r", "y"] as const).map((dye) => (DRAWN[band][dye] ? <path key={dye} d={DRAWN[band][dye]} className={`dm-${dye}`} /> : null))}
        </pattern>
        <rect width={columns} height={rows} fill={`url(#${key})`} />
      </g>
    );
  });
}

/** How many threads high a word is woven. Fewer and the letters lose their shape. */
const ROWS = 24;
const FACE = '800 200px Eczar, "Gemunu Libre", "Abhaya Libre"';
type Woven = { columns: number; path: string };
const woven = new Map<string, Woven>();

/** Lays a word on the grid: a stitch wherever the letter covers more than half of its place. */
function weave(text: string): Woven {
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  g.font = FACE;
  const m = g.measureText(text);
  const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const columns = Math.max(1, Math.round((width / height) * ROWS));
  const fine = 4;
  g.canvas.width = columns * fine;
  g.canvas.height = ROWS * fine;
  g.font = FACE;
  g.scale((columns * fine) / width, (ROWS * fine) / height);
  g.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  const { data } = g.getImageData(0, 0, columns * fine, ROWS * fine);
  let path = "";
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < columns; x++) {
      let ink = 0;
      for (let dy = 0; dy < fine; dy++) for (let dx = 0; dx < fine; dx++) ink += data[((y * fine + dy) * columns * fine + x * fine + dx) * 4 + 3]!;
      if (ink > (255 * fine * fine) / 2) path += `M${x} ${y + 0.05}h1v.9h-1z`;
    }
  return { columns, path };
}

/** A word woven into the cloth. It fills its box; \`dye\` is the colour of its thread. */
export function WovenText({ text, dye, className, ...place }: { text: string; dye: Dye; className?: string; x?: number; y?: number; width?: number; height?: number }) {
  // Capitals sit on the grid best. Sinhala has none and is left as it is.
  const word = text.toUpperCase();
  const [cloth, setCloth] = useState(() => woven.get(word));
  useLayoutEffect(() => {
    let alive = true;
    const known = woven.get(word);
    if (known) return setCloth(known);
    // Woven before its face has come, the word would keep a stand-in's shape.
    void document.fonts.load(FACE, word).then(() => {
      const made = woven.get(word) ?? weave(word);
      woven.set(word, made);
      if (alive) setCloth(made);
    });
    return () => {
      alive = false;
    };
  }, [word]);
  // Until it is woven it holds the tallest place a name may take, so the words under it are fitted with room to spare.
  return (
    <svg viewBox={`0 0 ${cloth?.columns ?? 40} ${ROWS}`} className={className} {...place}>
      {cloth ? <path d={cloth.path} className={`dm-${dye}`} /> : null}
    </svg>
  );
}
