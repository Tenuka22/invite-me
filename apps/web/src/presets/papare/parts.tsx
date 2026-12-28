import { useEffect, useRef } from "react";

import type { PartProps } from "../birthday/card";
import { mayPlay } from "../birthday/kit";
import { BELL, BellMouth, Blast, Player } from "./player";
import "./papare.css";

export function PapareAround({ live = false, celebrate = false }: PartProps) {
  const root = useRef<HTMLDivElement>(null);
  /** He fills his cheeks and blows, and the paper shoots out of the trumpet again. */
  const blow = () => {
    const el = root.current;
    if (!el || !mayPlay(live)) return;
    el.querySelector(".pp-puff")?.animate([{ transform: "none" }, { transform: "scale(1.28)", offset: 0.2 }, { transform: "scale(0.9)", offset: 0.4 }, { transform: "scale(1.12)", offset: 0.55 }, { transform: "none" }], { duration: 1300, easing: "ease-in-out" });
    el.querySelector(".pp-man")?.animate([{ transform: "none" }, { transform: "rotate(-2.5deg) translateY(1.5%)", offset: 0.2 }, { transform: "rotate(2deg) translateY(-1%)", offset: 0.34 }, { transform: "rotate(1deg)", offset: 0.6 }, { transform: "none" }], { duration: 1300, easing: "ease-in-out" });
    el.querySelectorAll(".pp-streamers path").forEach((streamer, i) => {
      streamer.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1.06, offset: 0.24 }, { strokeDashoffset: 1.06, offset: 0.3 }, { strokeDashoffset: 0 }], { duration: 1200, delay: i * 30, easing: "cubic-bezier(0.3, 0, 0.2, 1)" });
    });
    el.querySelectorAll(".pp-paper rect").forEach((bit, i) => {
      bit.animate([{ transform: "none" }, { transform: `translateY(${-14 - (i % 3) * 9}px) rotate(${i % 2 ? 200 : -200}deg)`, offset: 0.5 }, { transform: "none" }], { duration: 1500, delay: 260, easing: "ease-in-out" });
    });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new yes makes him blow
  useEffect(() => {
    if (celebrate) blow();
  }, [celebrate]);
  return (
    <div ref={root} className="pp-scene" data-tap={live || undefined} onClick={blow}>
      <div className="pp-man">
        <Player />
        <div className="pp-blast">
          <Blast />
          <div className="pp-bell">
            <BellMouth pose={BELL} />
          </div>
        </div>
      </div>
    </div>
  );
}
