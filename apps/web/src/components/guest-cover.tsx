import { type Card, type Opening, openingOf } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { CoverSheet, METHODS, type Method, coverFor } from "@/components/cover-art";
import { Envelope, EnvelopeScene, WORDS } from "@/components/envelope";
import { invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import "./guest-cover.css";

/** What hosts and guests call each opening. */
export const OPENING_LABEL: Record<Opening, string> = {
  own: "Its own",
  doors: "Doors",
  book: "Book",
  lift: "Lift",
  envelope: "Envelope",
  none: "No cover",
};

/** The page is told a moment after the tap, once the cover is seen to move; the cover is taken away when it is out of sight. */
const UNCOVER_MS = 350;
const GONE_MS = 2400;

/**
 * The closed invitation the guest meets first. Its opening is the host's choice, or the design's own.
 * The page itself lies under it from the start, seen through the hole; `onReveal` fires as the cover starts to move. `demo` shows the cover
 * as a tile: it opens on hover and takes no taps.
 */
export function GuestCover({ card, name, locale, onReveal, className, demo = false }: { card: Card; name: string; locale?: string; onReveal?: () => void; className?: string; demo?: boolean }) {
  const opening = openingOf(card);
  if (opening === "none") return null;
  if (opening === "envelope") {
    if (demo) return <Envelope card={card} name={name} className={cn("relative w-full", className)} />;
    return <EnvelopeScene card={card} name={name} locale={locale} onReveal={onReveal ?? noop} className={className} />;
  }
  return <PaperCover card={card} name={name} locale={locale} onReveal={onReveal} className={className} demo={demo} opening={opening} />;
}

const noop = () => {};

function PaperCover({ card, name, locale, onReveal, className, demo, opening }: { card: Card; name: string; locale?: string; onReveal?: () => void; className?: string; demo: boolean; opening: Exclude<Opening, "envelope" | "none"> }) {
  const [stage, setStage] = useState<"closed" | "opening" | "gone">("closed");
  // The reveal callback may change identity while the cover moves; it must not restart the timers.
  const reveal = useRef(onReveal);
  reveal.current = onReveal;
  const words = WORDS[locale === "si" ? "si" : "en"];
  const cover = coverFor(card);
  const method: Method = opening === "own" ? cover.method : opening;

  useEffect(() => {
    if (stage !== "opening") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const uncover = window.setTimeout(() => reveal.current?.(), still ? 0 : UNCOVER_MS);
    const gone = window.setTimeout(() => setStage("gone"), still ? 0 : GONE_MS);
    return () => {
      window.clearTimeout(uncover);
      window.clearTimeout(gone);
    };
  }, [stage]);

  if (stage === "gone") return null;
  const open = stage === "opening";
  return (
    <div
      lang={locale === "si" ? "si" : "en"}
      data-method={method}
      data-open={open || undefined}
      data-demo={demo || undefined}
      className={cn("guest-cover z-40 overflow-hidden", className ?? "fixed inset-0", open && "pointer-events-none")}
    >
      {demo ? (
        <div className="guest-scene">
          <InvitationThumb card={card} size="lg" className="guest-picture" />
        </div>
      ) : null}
      {Array.from({ length: METHODS[method] }, (_, i) => (
        <section key={i} aria-hidden className="guest-paper" style={{ "--i": i } as CSSProperties}>
          <CoverSheet card={card} words={words.invited} />
        </section>
      ))}
      {demo ? null : (
        // The whole cover opens it; the label says whose it is and shows where to press.
        <button type="button" onClick={() => setStage("opening")} disabled={open} aria-label={`${words.from(invitationTitle(card))}. ${words.button}`} className={cn("group absolute inset-0 grid cursor-pointer items-end justify-items-center px-5 pb-[max(0.9rem,env(safe-area-inset-bottom))] outline-none transition-opacity duration-300", open && "opacity-0")}>
          <span className="flex max-w-full items-center gap-4 rounded-full bg-[#fdf9ee] py-1.5 pl-6 pr-1.5 text-[#12392a] shadow-overlay outline-offset-4 outline-white group-focus-visible:outline-2">
            <span className="min-w-0 truncate font-ceremony text-lead">{name}</span>
            <span className="inline-flex min-h-12 shrink-0 items-center rounded-full px-6 text-body font-bold" style={{ background: cover.button ?? cover.stock, color: "#fffaf0" }}>{words.button}</span>
          </span>
        </button>
      )}
    </div>
  );
}
