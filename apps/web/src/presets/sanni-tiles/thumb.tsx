import "@fontsource/hanken-grotesk/latin-400.css";
import "@fontsource/hanken-grotesk/latin-600.css";
import "@fontsource/hanken-grotesk/latin-800.css";

import { type NameFace, thumbText, type ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";

type Tone = { back: string; paper: string; tile: string; ink: string; soft: string };

const TONES: Record<string, Tone> = {
  teal: { back: "#16282b", paper: "#dcd8c0", tile: "#86a9ab", ink: "#1f3033", soft: "#46585a" },
  clay: { back: "#2e1a15", paper: "#ead9c3", tile: "#cf8a70", ink: "#3a1f17", soft: "#6b4638" },
};

/** Capitals are wide, so the face is set wider than lowercase. */
const FACE: NameFace = { em: 0.8, boxCqw: 80, lineHeight: 1, zone: [0.12, 0.47], padCqw: 0 };
const OUTLINE = "#2a2420";
const line = { stroke: OUTLINE, strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;

function Sun({ a, b }: { a: string; b: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="size-full">
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M50 8 58 26H42Z" fill={b} {...line} transform={`rotate(${i * 45} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="22" fill={a} {...line} />
      <circle cx="50" cy="50" r="9" fill={b} {...line} />
    </svg>
  );
}

function Diamond({ a, b }: { a: string; b: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="size-full">
      <path d="M50 8 92 50 50 92 8 50Z" fill={a} {...line} />
      <path d="M50 26 74 50 50 74 26 50Z" fill={b} {...line} />
    </svg>
  );
}

function Arch({ a, b }: { a: string; b: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="size-full">
      <path d="M14 90V50a36 36 0 0 1 72 0v40Z" fill={a} {...line} />
      <path d="M30 90V52a20 20 0 0 1 40 0v38Z" fill={b} {...line} />
    </svg>
  );
}

function Rings({ a, b }: { a: string; b: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="size-full">
      <circle cx="50" cy="50" r="40" fill={a} {...line} />
      <circle cx="50" cy="50" r="27" fill={b} {...line} />
      <circle cx="50" cy="50" r="14" fill={a} {...line} />
    </svg>
  );
}

/** Six flat folk-art tiles in a 3 x 2 grid. Colours are fixed artwork, as on the printed tiles. */
const TILES: [typeof Sun, string, string][] = [
  [Sun, "#d9a638", "#c4472d"],
  [Diamond, "#e0793a", "#f1e3b8"],
  [Arch, "#4d7fb5", "#f1e3b8"],
  [Rings, "#6a9a4f", "#e8c25a"],
  [Arch, "#c4472d", "#f1e3b8"],
  [Sun, "#4d7fb5", "#e8c25a"],
];

/** A paper card of flat-colour tiles with heavy capitals and the date below. Grid 90 x 160. */
export function SanniThumb({ card, size }: ThumbArtProps) {
  const t = TONES[resolveLook(card.look).palette]!;
  const { name1, name2, date, nameStyle } = thumbText(card, size, FACE);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.back }}>
      <div
        className="absolute"
        style={{
          inset: "6%",
          background: t.paper,
          borderRadius: "2.5cqw",
          color: t.ink,
          fontFamily: '"Hanken Grotesk", ui-sans-serif, system-ui, sans-serif',
        }}
      >
        <p
          className="absolute left-[10%] right-[10%] font-extrabold uppercase"
          style={{ ...nameStyle, top: "12%", lineHeight: 1 }}
        >
          {name1} &amp; {name2}
        </p>
        <div className="absolute left-[10%] right-[10%] grid grid-cols-3 gap-[3cqw]" style={{ top: "50%" }}>
          {TILES.map(([Kind, a, b], i) => (
            <span
              key={i}
              className="grid place-items-center overflow-hidden p-[12%]"
              style={{ aspectRatio: "1", background: t.tile, borderRadius: "1.2cqw" }}
            >
              <Kind a={a} b={b} />
            </span>
          ))}
        </div>
        <p className="absolute left-[10%] font-semibold" style={{ bottom: "8%", fontSize: "max(12px, 13cqw)", color: t.soft }}>
          {date}
        </p>
      </div>
    </div>
  );
}
