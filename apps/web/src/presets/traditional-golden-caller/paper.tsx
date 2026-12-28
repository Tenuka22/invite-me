import "./paper.css";

/*
 * The card's own paper: three arches with a scalloped edge, cut one inside the other and set apart, so the words stand at
 * the back of a niche. The first is the colour of the bride's hair, the last is nearly the card's. Flowers of the same cut
 * paper grow up both sides.
 */

type Point = readonly [number, number];
const n = (v: number) => v.toFixed(1);

/** The edge of one sheet, up the left side, over the arch and down the right, in scallops of about `bite` units. */
function edge(width: number, height: number, inset: number, shoulder: number, bite: number) {
  const half = width / 2 - inset;
  const top = 34;
  const points: Point[] = [];
  const side = Math.max(2, Math.round((height - shoulder) / bite));
  for (let i = 0; i <= side; i++) {
    const t = i / side;
    // The foot of each side spreads inwards a little, where the flowers stand.
    points.push([inset + (1 - t) ** 6 * 26, height + 20 - t * (height + 20 - shoulder)]);
  }
  const arch = Math.max(4, Math.round((Math.PI / 2) * Math.sqrt((half ** 2 + (shoulder - top) ** 2) / 2) / bite));
  for (let i = 1; i <= arch; i++) {
    const a = (i / arch) * (Math.PI / 2);
    points.push([width / 2 - Math.cos(a) * half, shoulder - Math.sin(a) * (shoulder - top)]);
  }
  const all = [...points, ...points.slice(0, -1).reverse().map(([x, y]): Point => [width - x, y])];
  return all.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = all[i]!;
    const r = n(Math.hypot(x - px, y - py) * 0.56);
    return `${d}A${r} ${r} 0 0 1 ${n(x)} ${n(y)}`;
  }, `M${n(all[0]![0])} ${n(all[0]![1])}`);
}

/** A sheet is everything outside its edge, and runs on past the card. */
const sheets = (width: number, height: number, insets: readonly number[], shoulder: number, drop: number, bite: number) =>
  insets.map((inset, i) => `M${-width} ${-height}H${width * 2}V${height * 2}H${-width}Z${edge(width, height, inset, shoulder + i * drop, bite)}V${height * 1.5}H0Z`);

const TALL = { box: "0 0 390 844", paths: sheets(390, 844, [5, 12, 19], 236, 34, 13) };
const WIDE = { box: "0 0 1280 800", paths: sheets(1280, 800, [16, 36, 56], 330, 46, 25) };

function Niche({ shape, drawing: { box, paths } }: { shape: "tall" | "wide"; drawing: typeof TALL }) {
  return (
    <div className={`gp-niche is-${shape}`}>
      {/* The nearest sheet is drawn last. */}
      {[2, 1, 0].map((i) => (
        <svg key={i} viewBox={box} preserveAspectRatio="none" className={`gp-sheet is-${i}`}>
          <path d={paths[i]} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
        </svg>
      ))}
    </div>
  );
}

const leaf = "M0 0C-9-9-9-25 0-38C9-25 9-9 0 0Z";
/** Leaves up the stem: place, turn and size. */
const LEAVES = [
  [30, 196, -64, 0.9], [27, 176, 38, 0.85], [22, 152, -50, 0.85], [21, 130, 34, 0.75], [17, 106, -42, 0.7], [16, 84, 30, 0.62], [13, 62, -30, 0.56], [12, 44, 14, 0.5],
] as const;
/** Araliya: five broad petals that overlap one way round, yellow at the heart. */
const FLOWERS = [
  [24, 158, 0.86, 10], [40, 192, 1.08, 40], [14, 118, 0.66, 60], [16, 206, 0.95, 0], [66, 214, 0.8, 25],
] as const;

function Spray() {
  return (
    <svg viewBox="0 0 96 230" className="gp-spray">
      <path d="M40 232C22 190 26 120 11 30" className="gp-stem" />
      {LEAVES.map(([x, y, turn, size], i) => (
        <g key={y} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} className={i % 2 ? "gp-leaf" : "gp-leaf is-dark"}>
          <path d={leaf} />
          <path d="M0-3V-31" className="gp-vein" />
        </g>
      ))}
      {[-34, -8, 20, 46].map((turn, i) => (
        <path key={turn} d="M0 0C-12-12-11-34 0-46C11-34 12-12 0 0Z" transform={`translate(${74 + i * 2} 238) rotate(${turn})`} className={i % 2 ? "gp-lotus" : "gp-lotus is-deep"} />
      ))}
      {FLOWERS.map(([x, y, size, turn]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} className="gp-flower">
          {[0, 72, 144, 216, 288].map((a) => (
            <g key={a} transform={`rotate(${a})`}>
              <path d="M0 1C-13-3-14-19-3-23C8-22 9-8 0 1Z" />
              <path d="M0 0C-5-3-6-9-2-12C2-10 3-4 0 0Z" className="gp-heart" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Behind everything else on the card. */
export function Paper() {
  return (
    <div className="gp" aria-hidden="true">
      <Niche shape="tall" drawing={TALL} />
      <Niche shape="wide" drawing={WIDE} />
      <Spray />
      <Spray />
    </div>
  );
}
