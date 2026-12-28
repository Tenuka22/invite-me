import { type Card, openingOf } from "@invite-me/api/invites/card";
import type { TablePlace } from "@invite-me/api/invites/hall";
import type { PartyView } from "@invite-me/api/invites/store";
import { cn } from "@invite-me/ui/lib/utils";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { coverFor } from "@/components/cover-art";
import { GuestCover } from "@/components/guest-cover";
import { InvitationThumb } from "@/components/invitation-thumb";
import { SAMPLE_PARTY } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";

const SCREENS = {
  phone: { w: 390, h: 780 },
  computer: { w: 1280, h: 800 },
} as const;
export type Screen = keyof typeof SCREENS;
type Guest = Pick<PartyView, "displayName" | "ageGroup" | "seats" | "seatLabel" | "rules" | "locale"> & { table?: TablePlace | null };

/**
 * The real guest page of a design, working: motion, details and the reply sheet, filled with sample
 * content. It is laid out at the size of a phone or a computer and scaled to fit its box, so it looks
 * the way a guest gets it. Replies here go nowhere.
 */
export function LiveDesign({ card, name, party = SAMPLE_PARTY, screen, run = 0, morph, className }: { card: Card; /** What is shown, for a screen reader. */ name: string; /** Who opens it. */ party?: Guest; screen: Screen; /** Raise it to play the design again from the start. */ run?: number; /** The view-transition name a card glides in under. It marks the poster, which is the card's own shape, not the screen round it. */ morph?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0);
  const { w, h } = SCREENS[screen];
  /** The page that has booted. Until it matches, the design's poster holds its place. */
  const [ready, setReady] = useState("");
  /** The page the guest has uncovered. */
  const [opened, setOpened] = useState("");
  const page = `${card.preset}-${screen}-${run}`;
  const reveal = useCallback(() => setOpened(page), [page]);

  // The look goes in the address too, so the page is right from its first paint. Later changes arrive as messages.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new address would reload the page on every change
  const src = useMemo(() => `/preview/${card.preset}?look=${encodeURIComponent(JSON.stringify(card.look))}`, [page]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / w);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [w]);

  // The page asks for its content once it has booted, and gets it again whenever the look changes.
  useEffect(() => {
    const send = () => frame.current?.contentWindow?.postMessage({ type: "invite-preview", card, party }, window.location.origin);
    const onReady = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== "invite-preview-ready") return;
      send();
      setReady(page);
    };
    window.addEventListener("message", onReady);
    // The page may have asked before this one was listening. It answers the first card it gets, so sending is enough.
    send();
    return () => window.removeEventListener("message", onReady);
  }, [card, party, page]);

  const covered = openingOf(card) !== "none";
  // A card that is shut by itself must not be seen open first.
  const ownFront = openingOf(card) === "own" && coverFor(card).front !== undefined;
  // Under a cover the page is already seen, so it goes on from where it is; one that opens on a tap now opens by itself. Without
  // a cover it starts afresh, so its opening is seen from the first frame.
  const revealed = opened === page || !covered;
  useEffect(() => {
    if (ready === page && revealed) frame.current?.contentWindow?.postMessage({ type: "invite-preview-play", afresh: !covered }, window.location.origin);
  }, [ready, page, revealed, covered]);

  return (
    <div ref={box} className={cn("relative w-full overflow-hidden", className)} style={{ aspectRatio: `${w} / ${h}`, backgroundColor: `color-mix(in oklab, ${fieldFor(card.preset, card.look)} 80%, black)` }}>
      {/* Isolated, so none of the poster's own layers can rise above the live page; gone once that page covers it. */}
      <div aria-hidden className={cn("absolute inset-0 isolate grid place-items-center transition-opacity delay-(--duration-slow) duration-(--duration-slow)", (ready === page || ownFront) && "opacity-0")}>
        <div className="h-full w-fit" style={{ viewTransitionName: morph }}>
          <InvitationThumb card={card} size="lg" className="h-full w-auto max-w-none" />
        </div>
      </div>
      <iframe
        key={page}
        ref={frame}
        title={`${name} on a ${screen}`}
        src={src}
        className={cn("ph-no-capture absolute left-0 top-0 origin-top-left border-0 transition-opacity duration-(--duration-slow)", ready === page ? "opacity-100" : "opacity-0")}
        style={{ width: w, height: h, transform: `scale(${scale})` }}
      />
      {/* Laid out at the size of the screen, like the page under it, then scaled with it. */}
      {scale > 0 ? (
        <div className={cn("absolute left-0 top-0 origin-top-left", opened === page && "pointer-events-none", morph && "animate-[cover-in_320ms_340ms_ease-out_backwards]")} style={{ width: w, height: h, transform: `scale(${scale})` }}>
          <GuestCover key={`${page}-${openingOf(card)}`} card={card} name={party.displayName} locale={party.locale} onReveal={reveal} page={frame} className="absolute inset-0" />
        </div>
      ) : null}
    </div>
  );
}
