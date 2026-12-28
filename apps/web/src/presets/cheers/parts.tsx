import { type CSSProperties, useEffect, useRef } from "react";

import { type PartProps, type Place, place } from "../birthday/card";
import { mayPlay } from "../birthday/kit";
import "./cheers.css";

/** Each drawing with the shape it is drawn in, the side its arm reaches in from (-1 left, 1 right) and its place. */
const HANDS: (Place & { src: string; shape: string; from: number })[] = [
  { src: "wine", shape: "254 / 469", from: -1, w: 76, left: 8, top: "3%", delay: 0.4 },
  { src: "coupe", shape: "276 / 430", from: 1, w: 84, right: 6, top: "3%", delay: 0.6 },
  { src: "martini", shape: "412 / 351", from: -1, w: 92, left: -14, top: "46%", delay: 0.85 },
  { src: "thambili", shape: "271 / 465", from: 1, w: 78, right: -4, top: "43%", delay: 1.05 },
  { src: "lime", shape: "405 / 355", from: -1, w: 88, left: -12, top: "65%", delay: 1.25 },
  { src: "tea", shape: "368 / 458", from: 1, w: 82, right: -10, top: "64%", delay: 1.45 },
];
const STARS: (Place & { small?: boolean })[] = [
  { w: 14, left: 96, top: "6%", delay: 1.8 },
  { w: 10, right: 100, top: "14%", delay: 2 },
  { w: 12, left: 22, top: "36%", delay: 2.2 },
  { w: 14, right: 26, top: "33%", delay: 2.4 },
  { w: 10, left: 92, bottom: "24%", delay: 2.6 },
  { w: 12, right: 96, bottom: "21%", delay: 2.8 },
];

/**
 * The drawings, printed beforehand in each paper's ink. As stencils over a colour, browsers cut them out anew at every
 * repaint, a little differently each time, and they flickered.
 */
const INKED = import.meta.glob<string>("./art/*.webp", { eager: true, import: "default", query: "?url" });
const Ink = ({ src, shape, palette }: { src: string; shape: string; palette: string }) => <img src={INKED[`./art/${src}-${palette}.webp`]} alt="" draggable={false} className="ch-ink" style={{ aspectRatio: shape }} />;

export function CheersAround({ live = false, celebrate = false, palette }: PartProps & { palette: string }) {
  const root = useRef<HTMLDivElement>(null);
  /** Everyone raises their drink, one after another, and the flutes knock together. */
  const toast = () => {
    if (!mayPlay(live)) return;
    root.current?.querySelectorAll<HTMLElement>(".ch-hand > img").forEach((hand, i) => {
      hand.animate([{ translate: "0 0", rotate: "0deg" }, { translate: "0 -16%", rotate: `${i % 2 ? 7 : -7}deg` }, { translate: "0 0", rotate: "0deg" }], { duration: 900, delay: i * 90, easing: "cubic-bezier(0.3, 0, 0.3, 1)" });
    });
    root.current?.querySelector(".ch-clink > img")?.animate([{ scale: 1 }, { scale: "0.95 1.03", offset: 0.25 }, { scale: "1.06 0.98", offset: 0.4 }, { scale: 1 }], { duration: 800, delay: 250 });
    root.current?.querySelectorAll(".ch-sparks path").forEach((line) => line.animate([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: 0.5 }, { strokeDashoffset: -1, opacity: 1 }], { duration: 700, delay: 500 }));
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new yes raises the glasses
  useEffect(() => {
    if (celebrate) toast();
  }, [celebrate]);
  return (
    <div ref={root} className="ch-paper" data-tap={live || undefined} onClick={toast}>
      {STARS.map((star) => (
        <svg key={star.delay} viewBox="0 0 20 20" className="by-item ch-star" style={place(star)}>
          <path d="M10 1c.6 6 3 8.400 9 9-6 .6-8.400 3-9 9-.6-6-3-8.400-9-9 6-.6 8.400-3 9-9Z" fill="none" stroke="currentColor" strokeWidth="1.400" strokeLinejoin="round" />
        </svg>
      ))}
      {HANDS.map(({ src, shape, from, ...at }) => (
        <div key={shape} data-hand={src} className="by-item ch-hand" style={{ ...place(at), "--from": from } as CSSProperties}>
          <Ink palette={palette} src={src} shape={shape} />
        </div>
      ))}
      <div className="by-item ch-clink" style={place({ w: 152, left: 34, bottom: "1%", delay: 1.7 })}>
        <Ink palette={palette} src="clink" shape="480 / 329" />
        <svg viewBox="0 0 60 30" className="ch-sparks">
          {["M30 22V4", "M20 23 12 8", "M40 23 48 8", "M13 27 1 19", "M47 27l12-8"].map((d) => (
            <path key={d} d={d} pathLength={1} fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" />
          ))}
        </svg>
      </div>
      <div className="by-item ch-cake" style={place({ w: 84, right: 48, bottom: "1%", delay: 2 })}>
        <Ink palette={palette} src="cake" shape="317 / 445" />
      </div>
    </div>
  );
}
