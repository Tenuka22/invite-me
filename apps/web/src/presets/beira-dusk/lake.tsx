import { type CSSProperties, type MouseEvent, type RefObject, useEffect, useRef, useState } from "react";

import { useCopy } from "../copy";
import { Lake, Lamp } from "./scene";

type Floating = { id: number; x: number; y: number };

/** The lamps already out when a guest arrives. x and y are percentages of the view. */
const FIRST: readonly Floating[] = [
  { id: 0, x: 8, y: 93 },
  { id: 1, x: 71, y: 97 },
];
/** Where the lamps go when the guest says yes. */
const FLEET: readonly Floating[] = [
  { id: -1, x: 18, y: 99 },
  { id: -2, x: 83, y: 94.5 },
  { id: -3, x: 32, y: 95.5 },
  { id: -4, x: 94, y: 98.5 },
  { id: -5, x: 16, y: 88.5 },
];
const MOST = 12;

/** True in the panorama: beira.css sets `--wide` in its wide layout. */
export const isWide = (root: HTMLElement | null) => !!root && getComputedStyle(root).getPropertyValue("--wide").trim() === "1";

/**
 * Slides each plane by its depth as the guest points, drags or tilts the phone, so near things pass in
 * front of far ones. It only runs while something is moving.
 */
function useParallax(root: RefObject<HTMLElement | null>, off: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!el || off || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const planes = Array.from(el.querySelectorAll<HTMLElement>("[data-depth]"), (node) => ({ node, depth: Number(node.dataset.depth) }));
    const aim = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;
    let level: { beta: number; gamma: number } | null = null;
    const step = () => {
      now.x += (aim.x - now.x) * 0.09;
      now.y += (aim.y - now.y) * 0.09;
      const settled = Math.abs(aim.x - now.x) + Math.abs(aim.y - now.y) < 0.004;
      for (const { node, depth } of planes) node.style.transform = `translate3d(${(-now.x * depth * 7).toFixed(2)}px, ${(-now.y * depth * 2.5).toFixed(2)}px, 0)`;
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const go = (x: number, y: number) => {
      aim.x = Math.max(-1, Math.min(1, x));
      aim.y = Math.max(-1, Math.min(1, y));
      frame ||= requestAnimationFrame(step);
    };
    const onPoint = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      go(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      // However the phone is held when it opens counts as level.
      level ??= { beta: e.beta, gamma: e.gamma };
      go((e.gamma - level.gamma) / 22, (e.beta - level.beta) / 26);
    };
    el.addEventListener("pointermove", onPoint, { passive: true });
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onPoint);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [root, off]);
}

/** The lake on the card. A tap on the water sets a paper lamp afloat there; saying yes sends out five more. */
export function LakeView({ root, yes, still }: { root: RefObject<HTMLElement | null>; yes: boolean; still: boolean }) {
  const [lamps, setLamps] = useState<readonly Floating[]>(FIRST);
  const next = useRef(FIRST.length);
  const view = useRef<HTMLDivElement>(null);
  useParallax(root, still);

  const { c } = useCopy();
  const float = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (isWide(root.current)) {
      const water = view.current!.querySelector(".bd-plane-lamps")!.getBoundingClientRect();
      const hall = view.current!.querySelector(".bd-plane-hall")!.getBoundingClientRect();
      const id = next.current++;
      const byKey = e.detail === 0;
      // A key press has no place of its own: the lamp goes out beside the hall, clear of the buttons.
      const x = byKey ? 50 + ((id * 29) % 46) : Math.max(2, Math.min(98, ((e.clientX - water.left) / water.width) * 100));
      const y = byKey ? 97 : ((e.clientY - water.top) / water.height) * 100;
      // The water starts in front of the hall's jetty, in front of the small pavilion's stilts, or at the far bank.
      const across = (water.left + (x / 100) * water.width - hall.left) / hall.width;
      const back = across > 0.19 ? 94 : across > 0.07 ? 87 : 79;
      setLamps((all) => [...all, { id, x, y: Math.max(back, Math.min(99, y)) }].slice(-MOST));
      navigator.vibrate?.(10);
      return;
    }
    // A key press has no place of its own, so the lamp goes somewhere along the water.
    const x = Math.max(6, Math.min(94, e.detail === 0 ? 8 + ((next.current * 29) % 84) : ((e.clientX - r.left) / r.width) * 100));
    const id = next.current++;
    // Left of the terrace the water runs farther back.
    const back = x < 20 ? 87 : 94;
    setLamps((all) => [...all, { id, x, y: back + ((id * 0.62) % 1) * (99 - back) }].slice(-MOST));
    navigator.vibrate?.(10);
  };

  return (
    <div ref={view} className="bd-view bd-set">
      <Lake>
        <div className="bd-plane bd-plane-lamps" data-depth={1.4}>
          {[...lamps, ...(yes ? FLEET : [])].map(({ id, x, y }) => (
            <span
              key={id}
              className={`bd-lamp ${id < 0 ? "is-fleet" : id >= FIRST.length ? "is-new" : ""}`}
              style={{ "--x": x, top: `${y}%`, "--i": Math.abs(id), "--reach": Math.max(0, (y - 86) / 10) } as CSSProperties}
            >
              <Lamp />
            </span>
          ))}
        </div>
      </Lake>
      {still ? null : <button type="button" className="bd-tap" aria-label={c.floatLamp} title={c.floatLampHint} onClick={float} />}
    </div>
  );
}
