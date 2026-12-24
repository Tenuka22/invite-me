import type { CSSProperties } from "react";

import emerald from "./hall/emerald.webp";
import ivory from "./hall/ivory.webp";
import lamp from "./hall/lamp.webp";
import midnight from "./hall/midnight.webp";
import rose from "./hall/rose.webp";
import "./hall.css";

/*
 * What the doors open on: a palace hall in the evening, modelled in 3D for this design and rendered once per
 * colour (see CREDITS.md). The picture is 390 x 1000 card units and the foot of its first arch is at 588, so a
 * layout places the hall by saying where that line falls.
 */
const HALLS: Record<string, string> = { ivory, rose, midnight, emerald };

/** The still hall. Its arch stands on the bottom edge of whatever holds it. */
export function HallPicture({ backdrop }: { backdrop: string }) {
  return (
    <>
      <i className="ph-plaster" aria-hidden />
      <img src={HALLS[backdrop]} alt="" width={720} height={1846} className="ph-picture" draggable={false} />
    </>
  );
}

/** The light of each bay's lamp, from the far end of the hall to the near one: across, up from the arch's foot, size. */
const BAYS = [
  [195, 96, 26],
  [195, 104, 36],
  [195, 120, 56],
  [195, 164, 96],
] as const;

/** A push on a lamp: it swings and settles. */
function swing(e: { currentTarget: HTMLElement }) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  e.currentTarget.animate(
    [0, 9, -7, 5, -3.4, 2, -1, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })),
    { duration: 3600, easing: "ease-in-out", composite: "add" },
  );
}

/** The dark before the lamps are lit, the glow of each bay, and the two brass lamps nearest the guest. */
export function HallLights() {
  return (
    <div className="ph-lights" aria-hidden>
      <div className="ph-dusk" />
      {BAYS.map(([x, y, r], i) => (
        <i key={y} className="ph-glow" style={{ "--x": x, "--y": y, "--r": r, "--i": i } as CSSProperties} />
      ))}
      {[43, 347].map((x, i) => (
        <div key={x} className="ph-lamp" style={{ "--x": x, "--i": i + BAYS.length } as CSSProperties} onPointerDown={swing}>
          <i className="ph-halo" />
          <img src={lamp} alt="" width={140} height={257} draggable={false} />
        </div>
      ))}
    </div>
  );
}
