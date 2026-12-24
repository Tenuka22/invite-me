import { type RefObject, useEffect } from "react";

/** The most the sheet tips, in degrees, and how it springs back. */
const MOST = 5;
const PULL = 130;
const DRAG = 13;

/**
 * The sheet gives under a finger or follows the mouse: the pressed corner goes down, the shadow slides
 * and the light rakes over the relief. Writes only `transform` and `opacity`, and stops once it is still.
 */
export function useTip(card: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = card.current;
    if (!el || !enabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const at = { x: 0, y: 0, vx: 0, vy: 0 };
    const goal = { x: 0, y: 0 };
    let frame = 0;
    let then = 0;

    const draw = () => {
      const one = (name: string) => el.querySelector<HTMLElement>(name);
      const still = !at.x && !at.y;
      const light = -(at.x * 0.65 + at.y * 0.76);
      const tip = one(".pp-tip");
      const cast = one(".pp-cast");
      const glow = one(".pp-glow");
      const dusk = one(".pp-dusk");
      if (tip)
        tip.style.transform = still
          ? ""
          : `perspective(1200px) rotateX(${(-at.y * MOST).toFixed(3)}deg) rotateY(${(at.x * MOST).toFixed(3)}deg)`;
      if (cast)
        cast.style.transform = still
          ? ""
          : `translate(${(-at.x * 7).toFixed(2)}px, ${(-at.y * 7).toFixed(2)}px)`;
      if (glow) glow.style.opacity = Math.max(0, light).toFixed(3);
      if (dusk) dusk.style.opacity = Math.max(0, -light).toFixed(3);
      for (const rake of el.querySelectorAll<HTMLElement>(".pp-rake"))
        rake.style.opacity = Math.min(1, Math.max(0, -light)).toFixed(3);
    };
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - then) / 1000);
      then = now;
      at.vx += (PULL * (goal.x - at.x) - DRAG * at.vx) * dt;
      at.vy += (PULL * (goal.y - at.y) - DRAG * at.vy) * dt;
      at.x += at.vx * dt;
      at.y += at.vy * dt;
      const moving =
        Math.abs(goal.x - at.x) + Math.abs(goal.y - at.y) > 0.002 ||
        Math.abs(at.vx) + Math.abs(at.vy) > 0.01;
      if (!moving) Object.assign(at, { x: goal.x, y: goal.y, vx: 0, vy: 0 });
      draw();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const aim = (x: number, y: number) => {
      goal.x = x;
      goal.y = y;
      if (frame) return;
      then = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const press = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      // A mouse only leans on the sheet until it presses; a finger always presses.
      const force = e.buttons ? 1 : 0.55;
      const share = (v: number) => Math.max(-1, Math.min(1, v * 2 - 1)) * force;
      aim(share((e.clientX - box.left) / box.width), share((e.clientY - box.top) / box.height));
    };
    const lift = (e: PointerEvent) =>
      e.type === "pointerup" && e.pointerType === "mouse" ? press(e) : aim(0, 0);

    el.addEventListener("pointerdown", press);
    el.addEventListener("pointermove", press);
    for (const end of ["pointerup", "pointercancel", "pointerleave"] as const)
      el.addEventListener(end, lift);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerdown", press);
      el.removeEventListener("pointermove", press);
      for (const end of ["pointerup", "pointercancel", "pointerleave"] as const)
        el.removeEventListener(end, lift);
    };
  }, [card, enabled]);
}
