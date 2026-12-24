import type { CSSProperties } from "react";

import { at } from "../scene";
import arch from "./art/arch.webp";
import lamp from "./art/lamp.webp";
import swan from "./art/swan.webp";
import "./ran.css";

/** Petals fall down the two sides, clear of the words: across (% of the card), start (s), size. */
const PETALS = Array.from(
  { length: 14 },
  (_, i) =>
    ({
      "--left": `${i % 2 ? 4 + ((i * 11) % 64) / 3.9 : 79 + ((i * 13) % 62) / 3.9}%`,
      "--top": `${5 + ((i * 53) % 240) / 8.4}%`,
      "--s": `${(i % 7) * 0.6 + 0.05}s`,
      "--size": 4 + (i % 3) * 2,
    }) as CSSProperties,
);

export function RanBack() {
  return (
    <>
      <i className="ran-lacquer" />
      <img src={arch} alt="" className="ran-arch" draggable={false} />
      {PETALS.map((style, i) => (
        <i key={i} className="ran-petal" style={style} />
      ))}
    </>
  );
}

/** Two brass lamps with two flames each, and the pair of hansa between them. */
export function RanScene() {
  return (
    <>
      {[-22, 292].map((x, side) => (
        <div key={x} className="sc-at ran-lamp" style={at(x, 660, 120, 180)}>
          <img src={lamp} alt="" draggable={false} />
          {[46, 74].map((fx, k) => (
            <i
              key={fx}
              className="ran-flame"
              style={{ "--fx": fx, "--i": side * 2 + k + 1 } as CSSProperties}
            >
              <svg viewBox="0 0 12 22" aria-hidden>
                <path
                  d="M6 0C8 6 12 10 12 15C12 19 9 22 6 22C3 22 0 19 0 15C0 10 4 6 6 0Z"
                  fill="#ffc85c"
                />
                <ellipse cx="6" cy="16" rx="2.5" ry="4" fill="#fff6d8" />
              </svg>
            </i>
          ))}
        </div>
      ))}
      {[70, 192].map((x, i) => (
        <div key={x} className="sc-at ran-swan" style={at(x, 700, 128, 128, { "--k": i ? -1 : 1 })}>
          <img src={swan} alt="" draggable={false} />
        </div>
      ))}
    </>
  );
}
