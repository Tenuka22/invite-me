import type { CSSProperties } from "react";

import { at } from "../scene";
import araliya from "./art/araliya.webp";
import body from "./art/body.webp";
import night from "./art/night.webp";
import tail from "./art/tail.webp";
import "./mayura.css";

const FIREFLIES = Array.from(
  { length: 22 },
  (_, i) =>
    ({
      "--left": `${9 + ((i * 83 + 11) % 318) / 3.9}%`,
      "--top": `${11 + ((i * 149) % 640) / 8.44}%`,
      "--size": 2 + (i % 3),
      "--s": `${(i % 8) * 0.3}s`,
      "--rise": -10 - (i % 4) * 3,
      "--p": `${3 + (i % 3)}s`,
    }) as CSSProperties,
);

export function MayuraBack() {
  return (
    <>
      <img src={night} alt="" className="sc-paper may-sky" draggable={false} />
      {FIREFLIES.map((style, i) => (
        <i key={i} className="may-firefly" style={style} />
      ))}
      {[1, -1].map((k) => (
        <div key={k} className="may-araliya" style={{ "--k": k } as CSSProperties}>
          <img src={araliya} alt="" draggable={false} />
        </div>
      ))}
    </>
  );
}

/** The tail is its own layer behind the bird, so it can open from the bird's feet. */
export function MayuraScene() {
  return (
    <>
      <div className="sc-at may-tail" style={at(-15, 524, 420, 280)}>
        <img src={tail} alt="" draggable={false} />
      </div>
      <div className="sc-at may-bird" style={at(75, 568, 240, 240)}>
        <img src={body} alt="" draggable={false} />
      </div>
    </>
  );
}
