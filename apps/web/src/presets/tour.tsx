import { X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useCopy } from "./copy";

const KEY = "invite.tour.v1";

/** True the first time this browser opens a guest page; `markSeen` remembers it. */
export function useFirstVisit(enabled: boolean) {
  const [isFirst, setIsFirst] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    try {
      setIsFirst(localStorage.getItem(KEY) === null);
    } catch {
      setIsFirst(false);
    }
  }, [enabled]);
  const markSeen = useCallback(() => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // storage can be blocked; the hint then simply shows again next time
    }
    setIsFirst(false);
  }, []);
  return useMemo(() => ({ isFirst, markSeen }), [isFirst, markSeen]);
}

/**
 * One line in the floating bar, above "Will you attend?". It takes its own row in the bar, so the
 * fit keeps the card's words clear of it. Escape or the × dismisses it.
 */
export function Tour({ onDone }: { onDone: () => void }) {
  const { c } = useCopy();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  return (
    <div className="tour" role="status">
      <p className="tour-text">{c.changeAnytime}</p>
      <button type="button" className="tour-dismiss" aria-label={c.dismiss} onClick={onDone}>
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
