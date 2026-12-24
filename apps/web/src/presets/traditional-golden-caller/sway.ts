import { type PointerEvent, type Ref, useCallback, useEffect, useMemo, useRef } from "react";

import { strandY } from "./jewellery";

const LIMIT = 9;

/**
 * Hangs a set of strands on springs. Each swings about the neck: longer strands are slower and settle
 * later. Nothing runs while they are still. `reach` lists how low each one hangs, in card units.
 */
export function useSway(reach: readonly number[], enabled: boolean) {
  const nodes = useRef<(SVGGElement | null)[]>([]);
  /** Hangs from the last strand and swings with it. */
  const pendant = useRef<HTMLDivElement>(null);
  const angle = useRef(reach.map(() => 0));
  const speed = useRef(reach.map(() => 0));
  const frame = useRef(0);
  const last = useRef<{ x: number; y: number } | null>(null);

  const start = useCallback(() => {
    if (frame.current) return;
    let then = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - then) / 1000);
      then = now;
      let moving = false;
      for (let i = 0; i < reach.length; i++) {
        const pull = 62 - i * 5;
        speed.current[i]! += (-pull * angle.current[i]! - 1.9 * speed.current[i]!) * dt;
        angle.current[i] = Math.max(-LIMIT, Math.min(LIMIT, angle.current[i]! + speed.current[i]! * dt));
        if (Math.abs(angle.current[i]!) > 0.01 || Math.abs(speed.current[i]!) > 0.05) moving = true;
        const node = nodes.current[i];
        // Long strands sweep far at the sides of a wide screen, so that layout calms the swing (`--sway`).
        const turn = `rotate(calc(var(--sway, 1) * ${angle.current[i]!.toFixed(3)}deg))`;
        if (node) node.style.transform = turn;
        if (i === reach.length - 1 && pendant.current) pendant.current.style.transform = turn;
      }
      frame.current = moving ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [reach]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const push = useCallback(
    (i: number, by: number) => {
      if (!enabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      speed.current[i]! += by;
      start();
    },
    [enabled, start],
  );
  const pushAll = useCallback((by: number) => reach.forEach((_, i) => push(i, by * (1 - i * 0.05))), [push, reach]);

  /** Brushing across the necklaces drags the ones under the finger. */
  const brush = useMemo(
    () => ({
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const box = e.currentTarget.getBoundingClientRect();
        const unit = 390 / box.width;
        const now = { x: (e.clientX - box.left) * unit, y: (e.clientY - box.top) * unit };
        const before = last.current;
        last.current = now;
        if (!before) return;
        const by = Math.max(-14, Math.min(14, before.x - now.x));
        reach.forEach((low, i) => {
          const y = strandY(low, now.x - 195);
          const pendant = i === reach.length - 1 && now.y > low && Math.abs(now.x - 195) < 60;
          if (pendant || Math.abs(now.y - y) < 12) push(i, by * 0.9);
        });
      },
      onPointerLeave: () => {
        last.current = null;
      },
    }),
    [push, reach],
  );

  const refs = useMemo(() => reach.map((_, i): Ref<SVGGElement> => (node) => void (nodes.current[i] = node)), [reach]);
  return { pendant, strandRef: (i: number) => refs[i]!, push, pushAll, brush };
}
