import "@fontsource/libre-caslon-display/latin-400.css";
import "@fontsource/libre-caslon-display/latin-ext-400.css";
import { type CSSProperties, useId } from "react";

import { type NameFace, thumbText, type ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";
import { BloomArt, BLOOMS, Stem } from "./flowers";
import "./poppy.css";
import { wavePath } from "./wave";

const FACE: NameFace = { em: 0.67, boxCqw: 76, lineHeight: 0.95, zone: [0.26, 0.66], padCqw: 14 };
/** The sheet on a 90 x 160 grid, inside a margin of table. */
const [W, H] = [81, 149];
const SHEET = wavePath(W, H);

/** A poppy at the point where its petals meet the stem, in percent of the sheet. */
function Flower({
  of,
  x,
  y,
  size,
  lean,
  stem,
}: {
  of: keyof typeof BLOOMS;
  x: number;
  y: number;
  size: number;
  lean: number;
  stem: [number, number, string];
}) {
  const style = {
    left: `${x}%`,
    top: `${y}%`,
    "--size": `${size}cqw`,
    "--lean": `${lean}deg`,
    "--stem-w": `${stem[0]}cqw`,
    "--stem-h": `${stem[1]}cqw`,
    "--stem": "1.5cqw",
  };
  return (
    <div className="pp-flower" style={style as CSSProperties}>
      <Stem d={stem[2]} />
      <BloomArt bloom={BLOOMS[of]} />
    </div>
  );
}

/** The card as a small object: the thick sheet on its table, three poppies, the names and the date. */
export function PoppyThumb({ card, size }: ThumbArtProps) {
  const palette = resolveLook(card.look).palette!;
  const { name1, name2, nameStyle } = thumbText(card, size, FACE);
  const [yyyy, mm, dd] = card.date.split("-");
  const id = useId();
  return (
    <div className={`pp-thumb tone-poppy-${palette} absolute inset-0 overflow-hidden`}>
      <svg
        viewBox="0 0 90 160"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
        aria-hidden
      >
        <clipPath id={id} clipPathUnits="objectBoundingBox">
          <path d={SHEET} transform={`scale(${1 / W} ${1 / H})`} />
        </clipPath>
        <g transform="translate(4 4.5)">
          <path className="pp-thumb-far" d={SHEET} />
          <path className="pp-thumb-near" d={SHEET} />
          <path className="pp-thumb-stock" d={SHEET} transform="translate(0.7 1.2)" />
        </g>
      </svg>
      <div className="pp-thumb-sheet" style={{ clipPath: `url(#${id})` }}>
        <div className="pp-thumb-words">
          <p style={{ ...nameStyle, lineHeight: 0.95, flexShrink: 0 }}>
            {name1}
            <br />
            {name2}
          </p>
          <p className="pp-thumb-date">
            {dd}.{mm}.{yyyy!.slice(2)}
          </p>
        </div>
        <Flower
          of="b"
          x={97}
          y={66}
          size={36}
          lean={7}
          stem={[9, 40, "M100 0C60 22 18 52 0 100"]}
        />
        <Flower
          of="a"
          x={18}
          y={24}
          size={52}
          lean={24}
          stem={[20, 46, "M100 0C84 34 58 66 0 100"]}
        />
        <Flower
          of="c"
          x={85}
          y={84}
          size={58}
          lean={-14}
          stem={[38, 36, "M100 0C74 40 40 72 0 100"]}
        />
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden
        >
          <linearGradient id={`${id}edge`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.1" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="0.95" stopColor="#4a2c18" stopOpacity="0.5" />
          </linearGradient>
          <path d={SHEET} fill="none" stroke={`url(#${id}edge)`} strokeWidth="1.3" />
        </svg>
      </div>
    </div>
  );
}
