import { type RefObject, useLayoutEffect } from "react";

type Limits = { top: number; bottom: number; left: number; right: number; avoid?: DOMRect[] };

/** The smallest scale a large screen may shrink the card to; below it the stage scrolls instead. */
const MIN_FIT = 0.5;
/** Clear space kept between card text and the floating buttons. */
const GAP = 12;

/** The rectangle the text of a leaf actually fills: a stretched grid cell is wider than its words. */
function inkRect(node: HTMLElement): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect();
}

/**
 * Keeps long content on the one screen. A design lists the text blocks and the box they must stay
 * inside (plus an optional rectangle to keep clear of, like the floating buttons). Optional lines
 * (`data-fit-optional`, schedule details say) are hidden first; then the card is scaled down to
 * `MIN_FIT` (its text floors are divided by the scale, so they still hold); if that is not enough
 * the stage scrolls (`data-scroll`) instead of shrinking further.
 */
export function useFit(
  root: RefObject<HTMLElement | null>,
  blocks: string,
  limits: (root: HTMLElement) => Limits,
  deps: readonly unknown[],
) {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const stage = el.closest<HTMLElement>(".stage");
    // The floating button bar of this stage (not drawn in previews or print): its box is kept clear too.
    const floating = stage?.querySelector<HTMLElement>(".stage-bar");
    let waiting = false;
    const run = () => {
      // The cover sends the bar in from below the screen. The card is already fitted to where it comes to rest,
      // so measuring it on its way would take its room away and give it back.
      const travel = floating?.getAnimations().find((move) => !("animationName" in move) && !("transitionProperty" in move));
      if (travel) {
        if (waiting) return;
        waiting = true;
        const arrived = () => {
          waiting = false;
          if (el.isConnected) run();
        };
        travel.finished.then(arrived, arrived);
        return;
      }
      stage?.removeAttribute("data-scroll");
      el.style.setProperty("--fit", "1");
      // How far the card runs under the floating bar: a design can reserve it as padding (`--bar-h`).
      const bar = floating?.getBoundingClientRect();
      el.style.setProperty("--bar-h", `${bar && bar.height > 0 ? Math.max(0, el.getBoundingClientRect().bottom - bar.top) : 0}px`);
      const lines = Array.from(el.querySelectorAll<HTMLElement>(blocks)).flatMap((b) =>
        Array.from(b.querySelectorAll<HTMLElement>("*")).filter((n) => n.childElementCount === 0),
      );
      const optional = Array.from(el.querySelectorAll<HTMLElement>("[data-fit-optional]"));
      const overflows = () => {
        const box = limits(el);
        // Keep clear of the buttons themselves, not the full-width bar: side columns may run down beside them.
        const buttons = floating ? Array.from(floating.children, (c) => c.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0) : [];
        const avoid = [...(box.avoid ?? []), ...buttons];
        return lines.some((n) => {
          const r = inkRect(n);
          if (!r.width || !r.height) return false;
          const hits = avoid.some((a) => r.bottom > a.top - GAP && r.top < a.bottom + GAP && r.right > a.left - GAP && r.left < a.right + GAP);
          return hits || r.top < box.top - 1 || r.bottom > box.bottom + 1 || r.left < box.left - 1 || r.right > box.right + 1;
        });
      };
      const showOptional = (show: boolean) => {
        for (const n of optional) n.style.display = show ? "" : "none";
      };

      showOptional(true);
      if (!overflows()) return;
      showOptional(false);
      if (!overflows()) return;
      for (let s = 0.98; s >= MIN_FIT - 1e-6; s -= 0.02) {
        el.style.setProperty("--fit", s.toFixed(2));
        if (!overflows()) return;
      }
      // A preview or a printed sheet is a fixed picture: keep the smallest fit rather than scroll.
      if (stage?.classList.contains("is-lite")) return;
      el.style.setProperty("--fit", "1");
      stage?.setAttribute("data-scroll", "");
    };
    run();
    // Only the bar's own size and the viewport can change the fit: observing the card would loop, since scrolling changes its height.
    const ro = new ResizeObserver(run);
    if (floating) ro.observe(floating);
    window.addEventListener("resize", run);
    void document.fonts?.ready.then(run);
    // A face fetched later, when the language changes, moves the words again.
    document.fonts?.addEventListener("loadingdone", run);
    // Entrance animations scale and move the words; measure again once they settle.
    let settle = 0;
    const afterMotion = () => {
      cancelAnimationFrame(settle);
      settle = requestAnimationFrame(run);
    };
    el.addEventListener("animationend", afterMotion);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(settle);
      el.removeEventListener("animationend", afterMotion);
      window.removeEventListener("resize", run);
      document.fonts?.removeEventListener("loadingdone", run);
    };
    // biome-ignore lint/correctness/useExhaustiveDependencies: re-fit when the card text changes
  }, deps);
}
