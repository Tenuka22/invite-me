import { type CSSProperties, useEffect, useRef } from "react";

import type { PartProps } from "../birthday/card";
import { mayPlay } from "../birthday/kit";
import car from "./art/car.webp";
import "./little-racer.css";

export const LittleRacerAround = () => (
  <>
    <i className="lr-flag is-top" />
    <i className="lr-flag is-foot" />
  </>
);

/** Off to the right, and in again from the left. */
function drive(road: HTMLElement | null) {
  const ride = road?.querySelector(".lr-ride");
  if (!ride) return;
  const timing = { duration: 2800 };
  ride.animate(
    [
      { translate: "0 0" },
      { translate: "calc(var(--u) * -14) 0", offset: 0.12, easing: "cubic-bezier(0.6, 0, 0.9, 0.5)" },
      { translate: "100cqw 0", offset: 0.45 },
      { translate: "-100cqw 0", offset: 0.46, easing: "cubic-bezier(0.1, 0.6, 0.3, 1)" },
      { translate: "0 0" },
    ],
    timing,
  );
  ride.querySelectorAll(".lr-wheel").forEach((wheel) => wheel.animate([{ rotate: "0deg" }, { rotate: "1440deg" }], { ...timing, easing: "ease-in-out" }));
  ride.querySelector(".lr-balloon")?.animate([{ rotate: "0deg" }, { rotate: "12deg", offset: 0.1 }, { rotate: "-34deg", offset: 0.35 }, { rotate: "-34deg", offset: 0.65 }, { rotate: "14deg", offset: 0.9 }, { rotate: "0deg" }], timing);
}

/** The car and its balloon. A tap sends it round again. */
export function LittleRacerMiddle({ age, live = false, celebrate = false }: PartProps) {
  const road = useRef<HTMLDivElement>(null);
  const go = () => {
    if (mayPlay(live)) drive(road.current);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new yes starts the car
  useEffect(() => {
    if (celebrate) go();
  }, [celebrate]);
  return (
    <div ref={road} className="lr-road" data-tap={live || undefined} onClick={go}>
      <div className="lr-ride">
        <div className="lr-balloon">
          <svg viewBox="0 0 60 112">
            <path d="M30 66c-3 12 5 18 1 28s-2 12-1 18" fill="none" stroke="#24365c" strokeWidth="1.400" />
            <path d="m26 70 4-6 4 6Z" fill="#a51e16" />
            <ellipse cx="30" cy="34" rx="27" ry="32" fill="#cf2b20" />
            <path d="M14 24c2-7 6-11 12-13" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".55" />
          </svg>
          {age ? <b style={{ "--size": [34, 29, 22][String(age).length - 1] } as CSSProperties}>{age}</b> : null}
        </div>
        <div className="lr-car">
          <img src={car} alt="" draggable={false} />
          <b className="lr-door">{age ?? "★"}</b>
          <i className="lr-wheel" />
          <i className="lr-wheel" />
        </div>
        {live ? (
          <div className="lr-puffs">
            <i />
            <i />
            <i />
          </div>
        ) : null}
      </div>
      <i className="lr-line" />
    </div>
  );
}
