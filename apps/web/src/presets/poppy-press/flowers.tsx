import type { CSSProperties } from "react";

import fan from "./art/fan.webp";
import open from "./art/open.webp";
import side from "./art/side.webp";

/**
 * A slice of a bloom, cut along its veins so the join never shows: from one angle to another round the
 * foot (degrees, clockwise from straight up). `turn` and `shrink` say where it lies while the bloom is shut.
 */
type Slice = { from: number; to: number; turn: number; shrink?: number };

/**
 * One poppy as pressed relief. The picture is mid grey lit from the top left, with the petals' shape in
 * its alpha channel; the card's ink is laid under it, so one file serves every colour (see CREDITS.md).
 */
export type Bloom = {
  url: string;
  w: number;
  h: number;
  /** Where the petals meet the stem, as a share of the width and height. */
  foot: readonly [number, number];
  /** Bottom one first. */
  slices: readonly Slice[];
};

const FAN = [
  { from: -112, to: -38, turn: 58 },
  { from: 38, to: 112, turn: -58 },
  { from: -46, to: -12, turn: 26 },
  { from: 12, to: 46, turn: -26 },
  { from: -17, to: 17, turn: 0 },
] as const satisfies readonly Slice[];

export const BLOOMS = {
  a: { url: fan, w: 652, h: 515, foot: [0.483, 0.975], slices: FAN },
  b: { url: side, w: 645, h: 487, foot: [0.562, 0.985], slices: FAN },
  c: {
    url: open,
    w: 741,
    h: 738,
    foot: [0.505, 0.488],
    slices: [
      { from: 50, to: 141, turn: -64, shrink: 0.42 },
      { from: -138, to: -46, turn: -64, shrink: 0.42 },
      { from: 134, to: 230, turn: -64, shrink: 0.42 },
      { from: -52, to: 57, turn: -64, shrink: 0.42 },
    ],
  },
} as const satisfies Record<string, Bloom>;

/** The outline of a slice, in percent of the bloom's box. A fan's middle slice, which never turns, keeps the foot. */
function wedge({ w, h, foot }: Bloom, { from, to, turn }: Slice) {
  const [fx, fy] = [foot[0] * w, foot[1] * h];
  const at = (x: number, y: number) =>
    `${((x / w) * 100).toFixed(1)}% ${((y / h) * 100).toFixed(1)}%`;
  const points: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const a = ((from + ((to - from) * i) / 4) * Math.PI) / 180;
    points.push(at(fx + Math.sin(a) * w * 1.3, fy - Math.cos(a) * w * 1.3));
  }
  const base = !turn
    ? [
        at(fx + w * 0.1, fy),
        at(fx + w * 0.1, h * 1.02),
        at(fx - w * 0.1, h * 1.02),
        at(fx - w * 0.1, fy),
      ]
    : [at(fx, fy)];
  return `polygon(${[...points, ...base].join(",")})`;
}

/** One bloom. It is a single picture on posters, previews and in print, and cut into slices where it can move. */
export function BloomArt({
  bloom,
  moving = false,
}: {
  bloom: Bloom;
  /** Slices that can fold and open. */ moving?: boolean;
}) {
  const style = {
    "--relief": `url("${bloom.url}")`,
    "--foot": `${bloom.foot[0] * 100}% ${bloom.foot[1] * 100}%`,
    "--foot-x": bloom.foot[0],
    "--foot-y": bloom.foot[1],
    aspectRatio: `${bloom.w} / ${bloom.h}`,
  } as CSSProperties;
  return (
    <div className="pp-bloom" style={style}>
      <span className="pp-lip">
        <span />
      </span>
      {moving ? (
        <>
          {bloom.slices.map((slice: Slice, i) => (
            <span
              key={i}
              className="pp-slice"
              style={
                {
                  "--turn": `${slice.turn}deg`,
                  "--shrink": slice.shrink ?? 0.94,
                  "--i": i,
                } as CSSProperties
              }
            >
              <span className="pp-ink" style={{ clipPath: wedge(bloom, slice) }} />
            </span>
          ))}
          <span className="pp-rake">
            <span className="pp-ink" />
          </span>
        </>
      ) : (
        <span className="pp-ink" />
      )}
    </div>
  );
}

/** Folds a bloom shut and lets it spring open again. */
export function reopen(flower: Element, delay = 0) {
  if (flower.getAnimations({ subtree: true }).some((a) => a.playState === "running")) return;
  const shut = "rotate(var(--turn)) scale(var(--shrink))";
  flower
    .querySelectorAll(".pp-slice")
    .forEach((slice, i) =>
      slice.animate(
        [
          { transform: "none", easing: "cubic-bezier(0.5, 0, 0.7, 0.4)" },
          { transform: shut, offset: 0.3, easing: "cubic-bezier(0.2, 1.3, 0.4, 1)" },
          { transform: "none" },
        ],
        { duration: 1250, delay: delay + i * 30, fill: "backwards" },
      ),
    );
  flower
    .querySelector(".pp-lip")
    ?.animate(
      [{ opacity: 1 }, { opacity: 0, offset: 0.08 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }],
      { duration: 1250, delay },
    );
}

/** A stem in a stretchable box: the line keeps its thickness, only its path follows the box. */
export function Stem({ d }: { d: string }) {
  return (
    <svg
      className="pp-stem"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
    >
      <path className="pp-stem-lip" d={d} />
      <path className="pp-stem-ink" d={d} />
      <path className="pp-stem-vein" d={d} />
    </svg>
  );
}
