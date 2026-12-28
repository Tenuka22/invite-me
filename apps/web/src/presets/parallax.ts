import { type RefObject, useEffect } from "react";

/**
 * Slides each plane by its depth as the guest points, drags or tilts the phone, so near things pass in
 * front of far ones. It only runs while something is moving.
 */
export function useParallax(root: RefObject<HTMLElement | null>, off: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!el || off || el.closest(".is-lite, .sc-still") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The whole card answers to the pointer, also where the scene itself lets it through.
    const card = el.closest<HTMLElement>(".stage") ?? el;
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
      const r = card.getBoundingClientRect();
      go(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      // However the phone is held when it opens counts as level.
      level ??= { beta: e.beta, gamma: e.gamma };
      go((e.gamma - level.gamma) / 22, (e.beta - level.beta) / 26);
    };
    card.addEventListener("pointermove", onPoint, { passive: true });
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      cancelAnimationFrame(frame);
      card.removeEventListener("pointermove", onPoint);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [root, off]);
}
