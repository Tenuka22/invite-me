import { type CSSProperties, useEffect, useRef, useState } from "react";

/** Tiles across the phone card. Every tile takes its look from its place in a floor this wide, whatever the size of the wall. */
const ACROSS = 6;
/** Tiles across a guest page's walls: a wide screen shows as many of the last columns as fit, a phone only the first six. */
export const WIDE_ACROSS = 12;
/** Where each pattern sits on the glazed sheet (four across, three down). The first four make one rosette, two tiles wide. */
const ROSETTE = [0, 1, 2, 3];
const SINGLES = [
  [4, 7, 6, 5],
  [9, 8, 10, 11],
];

const spot = (n: number, down: number) => `${((n % 4) / 3) * 100}% ${(Math.floor(n / 4) / (down - 1)) * 100}%`;

/** Rosettes and squares of four single tiles take turns, like the draughtboard of a verandah floor. */
function patternAt(col: number, row: number) {
  const across = Math.floor(col / 2);
  const down = Math.floor(row / 2);
  const block = (across + down) % 2 === 0 ? ROSETTE : SINGLES[down % 2]!;
  return block[(row % 2) * 2 + (col % 2)]!;
}

type TileWallProps = {
  rows: number;
  /** Tiles across; those past the sixth are for wide screens only. */
  across?: number;
  /** The first row's place in the whole floor, so a second wall carries the pattern on. */
  from?: number;
  /** Tiles that rest with their face out. */
  faces: readonly number[];
  /** Loose tiles that rock until the wall is tapped. */
  peek?: readonly number[];
  yes?: boolean;
  still?: boolean;
};

/**
 * Rows of glazed tiles, each with one of eight carved Sanni faces on its back. They start face out and
 * turn over in a wave; a tap turns any tile again, and all the faces come back out when the guest says
 * `yes`. `still` draws only the side on show (previews, posters).
 * Decoration only, so it is hidden from screen readers and is not a tab stop.
 */
export function TileWall({ rows, across = ACROSS, from = 0, faces, peek, yes = false, still = false }: TileWallProps) {
  const [turned, setTurned] = useState<ReadonlySet<number>>(() => new Set(faces));
  const [touched, setTouched] = useState(false);
  const wall = useRef<HTMLDivElement>(null);
  const saidYes = useRef(yes);

  useEffect(() => {
    if (saidYes.current === yes) return;
    saidYes.current = yes;
    setTouched(false);
    setTurned(new Set(yes ? Array.from({ length: rows * across }, (_, n) => n) : faces));
  }, [yes, rows, across, faces]);

  // The card measures its words again after each animation that reaches it; the tiles do not move any words.
  useEffect(() => {
    const el = wall.current;
    const stop = (e: Event) => e.stopPropagation();
    el?.addEventListener("animationend", stop);
    return () => el?.removeEventListener("animationend", stop);
  }, []);

  const turn = (n: number) => {
    setTouched(true);
    setTurned((now) => {
      const next = new Set(now);
      if (!next.delete(n)) next.add(n);
      return next;
    });
    navigator.vibrate?.(8);
  };

  return (
    <div
      ref={wall}
      className={yes && !touched ? "st-tiles is-waving" : "st-tiles"}
      aria-hidden
      onClick={
        still
          ? undefined
          : (e) => {
              const n = (e.target as HTMLElement).closest<HTMLElement>("[data-n]")?.dataset.n;
              if (n) turn(Number(n));
            }
      }
    >
      {Array.from({ length: rows * across }, (_, n) => {
        const col = n % across;
        const row = from + Math.floor(n / across);
        const id = row * ACROSS + col;
        const isFace = turned.has(n);
        const style = {
          "--pattern": spot(patternAt(col, row), 3),
          "--face": spot((id * 5 + row) % 8, 2),
          "--wave": col + row,
          "--tilt": `${(((id * 37) % 11) - 5) * 0.09}deg`,
          "--sheen": `${(id * 53) % 100}%`,
        } as CSSProperties;
        return (
          <span key={n} data-n={n} data-wide={col >= ACROSS || undefined} className="st-tile" data-turned={isFace || undefined} data-stays={faces.includes(n) || undefined} data-peek={(!touched && !isFace && peek?.includes(n)) || undefined} style={style}>
            {still && isFace ? null : <i className="st-pattern" />}
            {still && !isFace ? null : <i className="st-face" />}
          </span>
        );
      })}
    </div>
  );
}
