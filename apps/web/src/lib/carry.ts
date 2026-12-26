import type { PointerEvent as ReactPointerEvent } from "react";

export type Point = { x: number; y: number };

/** Movement shorter than this is a press, not a drag. Fingers wander more than a mouse does. */
export const SLOP = { mouse: 5, finger: 9 };
/** A finger held still this long picks the thing up, even where a swipe would scroll. */
export const HOLD_MS = 220;

/** After a drag the browser still sends a click to whatever was under the pointer when it began. */
function swallowClick() {
  const swallow = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 60);
}

/**
 * Follows a mouse that pulls something out of a list. A plain press calls nothing here and arrives as a click.
 * `onEnd` gets null when the drag was called off.
 */
export function carry(event: ReactPointerEvent, { onMove, onEnd }: { onMove: (at: Point) => void; onEnd: (at: Point | null) => void }) {
  if (event.button !== 0 || event.pointerType !== "mouse") return;
  const from = { x: event.clientX, y: event.clientY };
  let at = from;
  let carrying = false;
  const listening = new AbortController();
  const { signal } = listening;
  const finish = (dropped: boolean) => {
    listening.abort();
    if (!carrying) return;
    swallowClick();
    onEnd(dropped ? at : null);
  };
  window.addEventListener(
    "pointermove",
    (e) => {
      at = { x: e.clientX, y: e.clientY };
      if (!carrying && Math.hypot(at.x - from.x, at.y - from.y) < SLOP.mouse) return;
      carrying = true;
      onMove(at);
    },
    { signal },
  );
  window.addEventListener("pointerup", () => finish(true), { signal });
  window.addEventListener("pointercancel", () => finish(false), { signal });
  window.addEventListener("keydown", (e) => e.key === "Escape" && finish(false), { signal });
}
