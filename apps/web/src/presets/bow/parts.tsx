import { type CSSProperties, useEffect, useState } from "react";

import { type PartProps, place } from "../birthday/card";
import bow from "./art/bow.webp";
import cake from "./art/cake.webp";
import "./bow.css";

/** More than this no longer fits on the cake, so the age stands on it as a number. */
const MOST = 16;

export const BowAround = () => (
  <>
    <div className="bw-panel" />
    <div className="by-item bw-bow" style={place({ w: 168, top: 4 })}>
      <img src={bow} alt="" draggable={false} />
    </div>
  </>
);

const Flame = () => <i className="bw-flame" />;

/** The cake. A tap blows the candles out, and another lights them again. */
export function BowMiddle({ age, live = false, celebrate = false }: PartProps) {
  const [out, setOut] = useState(false);
  // A yes lights them again.
  useEffect(() => {
    if (celebrate) setOut(false);
  }, [celebrate]);
  const count = !age ? 3 : age <= MOST ? age : 0;
  // Round the top of the cake, the ones at the back drawn first.
  const candles = Array.from({ length: count }, (_, i) => {
    const angle = count === 1 ? Math.PI / 2 : (i / count) * Math.PI * 2 + Math.PI / 2;
    const reach = count === 1 ? 0 : 1;
    return { i, x: 50 + Math.cos(angle) * 31 * reach, y: 11 + Math.sin(angle) * 4.200 * reach };
  }).sort((a, b) => a.y - b.y);
  return (
    <div className="bw-cake" data-tap={live || undefined} data-out={out || undefined} onClick={() => live && setOut((now) => !now)}>
      <img src={cake} alt="" draggable={false} />
      {candles.map(({ i, x, y }) => (
        <span key={i} className="bw-candle" style={{ left: `${x}%`, top: `${y}%`, "--i": i } as CSSProperties}>
          <Flame />
        </span>
      ))}
      {age && age > MOST ? (
        <span className="bw-number">
          {[...String(age)].map((digit, i) => (
            <b key={i} style={{ "--i": i } as CSSProperties}>
              <Flame />
              {digit}
            </b>
          ))}
        </span>
      ) : null}
    </div>
  );
}
