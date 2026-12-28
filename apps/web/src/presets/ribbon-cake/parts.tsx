import { useEffect, useRef } from "react";

import type { PartProps } from "../birthday/card";
import { mayPlay } from "../birthday/kit";
import "./ribbon.css";

/** The ribbons of the cake from the top down. The closed front is the same four, as large as the screen. */
export const RIBBONS = ["#ff8fb3", "#fff1d6", "#84cf9f", "#ffd34f"] as const;

/** A flame over its wick, standing on 0, 0. */
const Flame = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 2V-12" className="rc-wick" />
    <g className="rc-flame">
      <path d="M0-8C-15-16-12-32 0-50C12-32 15-16 0-8Z" fill="#ff8a1f" />
      <path d="M0-9C-7-14-6-23 0-33C6-23 7-14 0-9Z" fill="#fff1b8" />
    </g>
    <path d="M0-14C-9-24 9-32 0-44S-7-62 2-72" className="rc-smoke" pathLength={1} />
  </g>
);

/** The age in wax, a candle for each figure. A host who keeps it private gets three plain ones. */
function Candles({ age }: { age?: number }) {
  const figures = age ? [...String(age)] : [];
  return (
    <svg viewBox="0 0 390 180" className="rc-figure rc-candles">
      <pattern id="rc-wax" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width="16" height="16" fill="#e8246a" />
        <rect width="7" height="16" fill="#ff8fb3" />
      </pattern>
      {figures.length ? (
        figures.map((figure, i) => {
          const x = 195 + (i - (figures.length - 1) / 2) * 84;
          return (
            <g key={i}>
              <Flame x={x} y={66} />
              <text x={x} y={176} textAnchor="middle" className="rc-figure-back">{figure}</text>
              <text x={x} y={176} textAnchor="middle" className="rc-wax">{figure}</text>
            </g>
          );
        })
      ) : (
        [125, 195, 265].map((x) => (
          <g key={x}>
            <Flame x={x} y={84} />
            <rect x={x - 11} y={82} width={22} height={100} rx={4} fill="url(#rc-wax)" />
          </g>
        ))
      )}
    </svg>
  );
}

export function RibbonAround({ age, live = false, celebrate = false }: PartProps) {
  const root = useRef<HTMLDivElement>(null);
  /** The candles are blown out, smoke for a moment, and catch again. */
  const blow = () => {
    if (!mayPlay(live)) return;
    root.current?.querySelectorAll(".rc-flame").forEach((flame, i) => {
      flame.animate([{ transform: "none" }, { transform: "skewX(-34deg) scaleY(0.7)", offset: 0.08 }, { transform: "skewX(-50deg) scale(0)", offset: 0.14 }, { transform: "scale(0)", offset: 0.78 }, { transform: "scale(1.15)", offset: 0.92 }, { transform: "none" }], { duration: 2600, delay: i * 130 });
    });
    root.current?.querySelectorAll(".rc-smoke").forEach((smoke, i) => {
      smoke.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 1, offset: 0.12 }, { strokeDashoffset: 0, offset: 0.4 }, { strokeDashoffset: -1, offset: 0.76 }, { strokeDashoffset: -1 }], { duration: 2600, delay: i * 130 });
    });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new yes blows them out
  useEffect(() => {
    if (celebrate) blow();
  }, [celebrate]);
  return (
    <div ref={root} className="rc-scene" data-tap={live || undefined} onClick={blow}>
      <Candles age={age} />
      <svg viewBox="0 0 390 60" className="rc-figure rc-stand">
        <path d="M150 22H240L262 60H128Z" fill="#f7c84a" />
        <path d="M14 4H376C376 20 350 26 320 26H70C40 26 14 20 14 4Z" fill="#ffdf7a" />
        <path d="M14 4H376V9H14Z" fill="#fff1d6" />
      </svg>
      {RIBBONS.map((colour, i) => (
        <div key={colour} className="rc-ribbon" data-ribbon={i} style={{ background: colour, top: `${(172 + i * 36) / 3.6}%` }} />
      ))}
      <svg viewBox="0 0 390 80" className="rc-figure rc-icing">
        <path d="M34 26C34 12 44 6 58 6H332C346 6 356 12 356 26V40C356 56 334 56 334 40C334 30 316 30 316 42V54C316 72 292 72 292 54V44C292 32 272 32 272 42C272 54 250 54 250 42C250 32 230 32 230 46V62C230 78 206 78 206 62V44C206 32 186 32 186 42C186 56 164 56 164 42C164 32 144 32 144 44V54C144 70 120 70 120 54V42C120 32 100 32 100 40C100 52 78 52 78 42C78 32 60 32 60 42V48C60 62 34 60 34 44Z" fill="#fffaf0" />
        {[66, 109, 152, 195, 238, 281, 324].map((x) => <g key={x}><circle cx={x} cy={8} r={13} fill="#fffaf0" /><circle cx={x} cy={-3} r={7.500} fill="#e8246a" /><path d={`M${x} -10C${x + 2} -17 ${x + 6} -20 ${x + 10} -21`} className="rc-stalk" /></g>)}
      </svg>
    </div>
  );
}
