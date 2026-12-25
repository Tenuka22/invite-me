import { useSyncExternalStore } from "react";

/** Whether a media query matches. False on the server and until the page has woken up. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** From here up there is room beside the page for a side panel; below it, options open as bottom sheets. */
export const WIDE = "(min-width: 48rem)";
