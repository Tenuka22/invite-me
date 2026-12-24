import type { CSSProperties } from "react";

import { at } from "../scene";
import butterfly from "./art/butterfly.webp";
import lake from "./art/lake.webp";
import leaves from "./art/leaves.webp";
import lotus from "./art/lotus.webp";
import "./nelum.css";

export function NelumBack() {
  return <img src={lake} alt="" className="sc-paper nel-lake" draggable={false} />;
}

/** Where each butterfly rests, its tilt, where it comes in from, and the two turns of its round. */
const BUTTERFLIES = [
  {
    place: at(312, 626, 66, 66),
    style: {
      "--tilt": "-18deg",
      "--turn": "-30deg",
      "--fx": 70,
      "--x1": -30,
      "--x2": -10,
      "--in": "1s",
    },
  },
  {
    place: at(12, 616, 40, 40),
    style: {
      "--tilt": "20deg",
      "--turn": "8deg",
      "--fx": -60,
      "--x1": 26,
      "--x2": 8,
      "--in": "2s",
    },
  },
];

export function NelumScene() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <i key={i} className="sc-at nel-ripple" style={at(85, 770, 220, 28, { "--i": i })} />
      ))}
      <div className="sc-at nel-leaves" style={at(-15, 526, 420, 280)}>
        <img src={leaves} alt="" draggable={false} />
      </div>
      <div className="sc-at nel-small" style={at(13, 725, 130, 130)}>
        <img src={lotus} alt="" draggable={false} />
      </div>
      <div className="sc-at nel-bloom" style={at(83, 581, 250, 250)}>
        <img src={lotus} alt="" draggable={false} />
      </div>
      {BUTTERFLIES.map(({ place, style }, i) => (
        <div key={i} className="sc-at nel-fly" style={{ ...place, ...style } as CSSProperties}>
          <img src={butterfly} alt="" draggable={false} />
        </div>
      ))}
    </>
  );
}
