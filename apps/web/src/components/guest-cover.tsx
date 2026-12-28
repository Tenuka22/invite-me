import { type Card, type Opening, openingOf } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { useEffect, useId, useRef, useState } from "react";

import { Envelope, EnvelopeScene, WORDS } from "@/components/envelope";
import { invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { fieldFor } from "@/presets/thumbs";
import type { CSSProperties } from "react";
import "./guest-cover.css";

/** What hosts and guests call each opening. */
export const OPENING_LABEL: Record<Opening, string> = {
  doors: "Doors",
  book: "Book",
  lift: "Lift",
  envelope: "Envelope",
  none: "No cover",
};

/** The page starts under the picture of itself while the paper is still moving, and the picture then dissolves into it. See `guest-cover.css`. */
const UNCOVER_MS = 700;
const GONE_MS = 2000;

/**
 * The closed invitation the guest meets first. Its opening is the host's choice, or the design's own.
 * `onReveal` fires as the cover starts to move, so the page can start behind it. `demo` shows the cover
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
      data-opening={opening}
      data-open={open || undefined}
      data-demo={demo || undefined}
      className={cn("guest-cover z-40 overflow-hidden", className ?? "fixed inset-0", open && "pointer-events-none")}
      style={{ "--field": fieldFor(card.preset, card.look) } as CSSProperties}
    >
      <div className="guest-scene">
        <InvitationThumb card={card} size="lg" className="guest-picture" />
      </div>
      {opening === "doors" ? (
        <>
          <Paper card={card} words={words.invited} half="left" />
          <Paper card={card} words={words.invited} half="right" />
        </>
      ) : (
        <Paper card={card} words={words.invited} />
      )}
      {demo ? null : (
        // The whole cover opens it; the label says whose it is and shows where to press.
        <button type="button" onClick={() => setStage("opening")} disabled={open} aria-label={`${words.from(invitationTitle(card))}. ${words.button}`} className={cn("group absolute inset-0 grid cursor-pointer items-end justify-items-center px-5 pb-[max(0.9rem,env(safe-area-inset-bottom))] outline-none transition-opacity duration-300", open && "opacity-0")}>
          <span className="flex max-w-full items-center gap-4 rounded-full bg-[#fdf9ee] py-1.5 pl-6 pr-1.5 text-[#12392a] shadow-overlay outline-offset-4 outline-white group-focus-visible:outline-2">
            <span className="min-w-0 truncate font-ceremony text-lead">{name}</span>
            <span className="key key-areca inline-flex min-h-12 shrink-0 items-center rounded-full px-6 text-body font-bold text-white">{words.button}</span>
          </span>
        </button>
      )}
    </div>
  );
}

/** The first letter as it is read, so a Sinhala letter keeps its vowel sign. */
function initial(name: string) {
  const [first] = new Intl.Segmenter("si", { granularity: "grapheme" }).segment(name.trim());
  return first?.segment.toUpperCase() ?? "";
}

/** A spray climbing the left edge of the paper: where each leaf sits, which way it points and how long it is. */
const LEAVES = Array.from({ length: 15 }, (_, i) => {
  const t = i / 14;
  return { x: 26 + Math.sin(t * 5) * 9 + (1 - t) ** 3 * 62, y: 742 - t * 330, turn: (i % 2 ? 58 : -48) + Math.sin(t * 5) * 14, size: 1.15 - t * 0.5 };
});
const ROSES = [
  [44, 712, 1],
  [92, 736, 0.8],
  [27, 660, 0.7],
] as const;

/** The window in the paper, and everything outside it as far as the widest screen. */
const WINDOW = { cx: 195, cy: 268, rx: 132, ry: 158 };
const SHEET = `M-3000-3000H3390V3780H-3000Z M${WINDOW.cx - WINDOW.rx} ${WINDOW.cy}a${WINDOW.rx} ${WINDOW.ry} 0 1 0 ${2 * WINDOW.rx} 0a${WINDOW.rx} ${WINDOW.ry} 0 1 0 ${-2 * WINDOW.rx} 0Z`;

/** Heavy ivory paper with a moulded oval cut in it, through which the design is seen. A `half` is one leaf of a pair of doors. */
function Paper({ card, words, half }: { card: Card; words: string; half?: "left" | "right" }) {
  const id = useId();
  const letters = [card.name1, card.name2].map(initial).filter(Boolean);
  return (
    <div data-half={half} className="guest-paper" aria-hidden>
      <svg viewBox="0 0 390 780">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fffdf7" />
            <stop offset="0.5" stopColor="#d9d2c4" />
            <stop offset="1" stopColor="#f6f0e4" />
          </linearGradient>
        </defs>
        {/* The paper's thickness throws a shadow into the window. */}
        {[22, 14, 7].map((width) => (
          <ellipse key={width} {...WINDOW} cy={WINDOW.cy + 3} fill="none" stroke="#1d1509" strokeOpacity={0.13} strokeWidth={width} />
        ))}
        <path d={SHEET} fillRule="evenodd" className="guest-stock" />
        {/* The moulding: a rounded rim, lit from the top left, between two fine lines. */}
        <ellipse {...WINDOW} rx={WINDOW.rx + 7} ry={WINDOW.ry + 7} fill="none" stroke={`url(#${id})`} strokeWidth={14} />
        <ellipse {...WINDOW} rx={WINDOW.rx + 15} ry={WINDOW.ry + 15} fill="none" stroke="#6b5f4a" strokeOpacity={0.45} strokeWidth={0.8} />
        <ellipse {...WINDOW} fill="none" stroke="#6b5f4a" strokeOpacity={0.5} strokeWidth={0.8} />
        <ellipse {...WINDOW} rx={WINDOW.rx + 5} ry={WINDOW.ry + 5} fill="none" stroke="#fff" strokeOpacity={0.8} strokeWidth={1.4} />
        <g fill={`url(#${id})`} stroke="#6b5f4a" strokeOpacity={0.55} strokeWidth={0.8}>
          <path d="M195 82c-9 0-15 7-15 16s6 17 15 23c9-6 15-14 15-23s-6-16-15-16Z" />
          <path d="M178 112c-13-14-32-9-34 3-1 8 9 11 12 5 7 5 16 1 22-8ZM212 112c13-14 32-9 34 3 1 8-9 11-12 5-7 5-16 1-22-8Z" />
          <path d="M195 420c-6 0-10 6-10 12s4 11 10 15c6-4 10-9 10-15s-4-12-10-12Z" />
        </g>
        {[1, -1].map((way) => (
          <g key={way} transform={way === 1 ? undefined : "translate(390) scale(-1 1)"} className="guest-spray">
            <path d={`M${LEAVES.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`} fill="none" strokeWidth={1.6} />
            {LEAVES.map(({ x, y, turn, size }) => (
              <g key={y} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${size.toFixed(2)})`}>
                <path d="M0 0C-10-9-9-24 0-34C9-24 10-9 0 0Z" />
                <path d="M0-2V-28" fill="none" />
              </g>
            ))}
            {ROSES.map(([x, y, size]) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${size})`} className="guest-rose">
                {[0, 72, 144, 216, 288].map((turn) => (
                  <path key={turn} d="M0 0C-15-4-16-22 0-24C16-22 15-4 0 0Z" transform={`rotate(${turn})`} />
                ))}
                <circle r={7} />
                <path d="M-4 1C-3-5 4-4 3 1S-2 4-1 0" fill="none" />
              </g>
            ))}
          </g>
        ))}
        <text x={195} y={504} className="guest-invited">
          {words}
        </text>
        <text x={195} y={566} className="guest-letters">
          {letters.join(" & ")}
        </text>
      </svg>
    </div>
  );
}
