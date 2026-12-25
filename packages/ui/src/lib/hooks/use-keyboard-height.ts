import { useEffect } from "react";

/** Keeps `--kb`, the height the on-screen keyboard covers, on the document while `on`. */
export function useKeyboardHeight(on: boolean) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return;
    const root = document.documentElement.style;
    const measure = () => root.setProperty("--kb", `${Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop))}px`);
    measure();
    view.addEventListener("resize", measure);
    view.addEventListener("scroll", measure);
    return () => {
      view.removeEventListener("resize", measure);
      view.removeEventListener("scroll", measure);
      root.removeProperty("--kb");
    };
  }, [on]);
}
