import { tidyText } from "@invite-me/api/invites/card";
import { useEffect, useRef, useState } from "react";

/** Lines typed in capitals are set in mixed case, which reads faster. Anything already mixed stays as typed. */
export function calm(text: string, mode: "names" | "sentence") {
  const line = tidyText(text);
  if (line !== line.toUpperCase()) return line;
  const lower = line.toLowerCase();
  return mode === "names" ? lower.replace(/(^|[-\s.(])\p{L}/gu, (c) => c.toUpperCase()) : lower;
}

/** Whole days from the guest's today to the wedding, negative once it has passed. Call it after a tap, not while rendering: the server's today can differ. */
export function daysLeft(iso: string) {
  const now = new Date();
  return Math.round((Date.parse(iso) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);
}

/**
 * True once the guest has said yes on this visit and the reply panel has closed, so the celebration is seen,
 * not played behind the panel. A returning guest does not see it again.
 */
export function useJustSaidYes(answer: string) {
  const before = useRef(answer);
  const [yes, setYes] = useState(false);
  useEffect(() => {
    if (before.current === answer) return;
    before.current = answer;
    setYes(false);
    if (answer !== "yes") return;
    const celebrate = () => {
      if (document.querySelector(".stage-sheet")) return;
      watch.disconnect();
      setYes(true);
    };
    const watch = new MutationObserver(celebrate);
    watch.observe(document.body, { childList: true, subtree: true });
    celebrate();
    return () => watch.disconnect();
  }, [answer]);
  return yes;
}
