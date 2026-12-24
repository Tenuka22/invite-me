import { useCallback, useEffect, useRef, useState } from "react";

/** How long the card must have been on screen before a guest can be asked. */
const READ_MS = 5000;
/** A glance at another app is not leaving. */
const AWAY_MS = 1500;
/** Back on the page: the card is seen first, then the question. */
const RETURN_MS = 700;
/** On a slow connection the question is asked without waiting for the saved answer any longer. */
const CHECK_MS = 1200;
/** Marks the extra history entry that the back button lands on first. */
const MARK = "inviteReminder";

const askedKey = () => `invite.reminded:${window.location.pathname}`;

function wasAsked() {
  try {
    return sessionStorage.getItem(askedKey()) !== null;
  } catch {
    return false;
  }
}

function rememberAsked() {
  try {
    sessionStorage.setItem(askedKey(), "1");
  } catch {
    // storage can be blocked; the question is still asked only once until the page is reloaded
  }
}

const onMark = () => Boolean((window.history.state as Record<string, unknown> | null)?.[MARK]);

/**
 * Asks a guest who has not answered, once per visit, when they are about to leave: the back button or
 * gesture, the pointer going up to the tabs, or coming back after switching away. Closing the tab or the
 * app cannot be caught: browsers allow no message of ours there.
 *
 * Back works through one extra history entry, added only after the guest has touched the page (browsers skip
 * entries added before that). It is taken away again once it has no use, so back never needs a third press.
 */
export function useLeaveReminder({
  latestAnswer,
  waiting,
  sheetOpen,
  ask,
  closeSheets,
}: {
  /** Reads the saved answer, which may have been given on another phone. Without it there is no reminder. */
  latestAnswer?: () => Promise<string>;
  /** No answer yet, and none being saved. */
  waiting: boolean;
  sheetOpen: boolean;
  ask: () => void;
  closeSheets: () => void;
}) {
  const live = latestAnswer !== undefined;
  // Read on the first effect: the server cannot know. Starting as asked also clears an extra entry left by a reload.
  const [asked, setAsked] = useState(true);
  const now = useRef({ latestAnswer, waiting, sheetOpen, asked, ask, closeSheets });
  now.current = { latestAnswer, waiting, sheetOpen, asked, ask, closeSheets };
  /** Set while we step off the extra entry ourselves, so that move is not taken for the guest's. */
  const stepping = useRef(false);
  const checking = useRef(false);

  useEffect(() => {
    if (live) setAsked(wasAsked());
  }, [live]);

  const stepBack = useCallback(() => {
    if (!onMark()) return;
    stepping.current = true;
    window.history.back();
  }, []);

  /** Opens the question, unless it is no longer needed. False when an answer was given somewhere else. */
  const tryAsk = useCallback(async () => {
    const { latestAnswer: latest, waiting: wait, sheetOpen: open, asked: done } = now.current;
    if (!latest || !wait || open || done || checking.current) return true;
    checking.current = true;
    const saved = await Promise.race([
      latest().catch(() => "pending"),
      new Promise<string>((resolve) => window.setTimeout(resolve, CHECK_MS, "pending")),
    ]);
    checking.current = false;
    if (saved !== "pending") return false;
    if (now.current.sheetOpen || !now.current.waiting) return true;
    rememberAsked();
    setAsked(true);
    now.current.ask();
    return true;
  }, []);

  useEffect(() => {
    if (!live) return;
    const onPop = () => {
      if (stepping.current) {
        stepping.current = false;
        return;
      }
      if (onMark()) return;
      const { waiting: wait, sheetOpen: open, asked: done } = now.current;
      if (open) now.current.closeSheets();
      else if (wait && !done) void tryAsk().then((kept) => kept || window.history.back());
      else window.history.back();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [live, tryAsk]);

  // Answered, or asked already: the extra entry has done its work.
  useEffect(() => {
    if (live && !sheetOpen && (asked || !waiting)) stepBack();
  }, [live, sheetOpen, asked, waiting, stepBack]);

  const watching = live && waiting && !asked;
  useEffect(() => {
    if (!watching) return;
    let seen = 0;
    let shownAt = document.visibilityState === "visible" ? performance.now() : null;
    let hiddenAt = 0;
    let armTimer = 0;
    let askTimer = 0;
    const readFor = () => seen + (shownAt === null ? 0 : performance.now() - shownAt);

    const arm = () => {
      if (onMark() || document.visibilityState !== "visible") return;
      const left = READ_MS - readFor();
      window.clearTimeout(armTimer);
      if (left > 0) {
        armTimer = window.setTimeout(arm, left + 20);
        return;
      }
      // The browser's own method: the router wraps `history.pushState` and would treat this as a page change.
      History.prototype.pushState.call(window.history, { ...window.history.state, [MARK]: true }, "");
    };

    const onLeaveTop = (e: MouseEvent) => {
      if (e.clientY <= 0 && e.buttons === 0 && readFor() >= READ_MS) void tryAsk();
    };

    const onVisibility = () => {
      window.clearTimeout(askTimer);
      if (document.visibilityState === "hidden") {
        seen = readFor();
        shownAt = null;
        hiddenAt = Date.now();
        return;
      }
      shownAt = performance.now();
      if (seen >= READ_MS && Date.now() - hiddenAt >= AWAY_MS) askTimer = window.setTimeout(() => void tryAsk(), RETURN_MS);
    };

    window.addEventListener("click", arm);
    window.addEventListener("keydown", arm);
    document.documentElement.addEventListener("mouseleave", onLeaveTop);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(armTimer);
      window.clearTimeout(askTimer);
      window.removeEventListener("click", arm);
      window.removeEventListener("keydown", arm);
      document.documentElement.removeEventListener("mouseleave", onLeaveTop);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [watching, tryAsk]);
}
