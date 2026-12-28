import { cn } from "@invite-me/ui/lib/utils";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { type ReactNode, useEffect, useRef } from "react";

const SPRING = { stiffness: 120, damping: 14 };

/**
 * Tips a card towards the pointer, so it reads as a thing in space. It follows the pointer over the
 * nearest `data-tilt-area`, or over itself when there is none.
 */
export function Tilt({ children, className, active = true }: { children: ReactNode; className?: string; /** Off, it lies flat but keeps its place in the tree, so what it holds is not rebuilt when this turns on. */ active?: boolean }) {
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const rotateX = useSpring(0, SPRING);
  const rotateY = useSpring(0, SPRING);
  useEffect(() => {
    const el = box.current;
    if (!el || still || !active) return;
    const area = el.closest<HTMLElement>("[data-tilt-area]") ?? el;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const r = area.getBoundingClientRect();
      rotateY.set(((event.clientX - r.left) / r.width - 0.5) * 18);
      rotateX.set((0.5 - (event.clientY - r.top) / r.height) * 14);
    };
    const rest = () => {
      rotateX.set(0);
      rotateY.set(0);
    };
    rest();
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", rest);
    return () => {
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", rest);
    };
  }, [still, active, rotateX, rotateY]);
  return (
    <div ref={box} className={cn("[perspective:1000px]", className)}>
      <motion.div style={{ rotateX, rotateY }}>{children}</motion.div>
    </div>
  );
}
