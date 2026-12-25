import type { Card } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { InvitationThumb } from "@/components/invitation-thumb";
import { SAMPLE_PARTY } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";

const SCREENS = {
  phone: { w: 390, h: 780 },
  computer: { w: 1280, h: 800 },
} as const;
export type Screen = keyof typeof SCREENS;

/**
 * The real guest page of a design, working: motion, details and the reply sheet, filled with sample
 * content. It is laid out at the size of a phone or a computer and scaled to fit its box, so it looks
 * the way a guest gets it. Replies here go nowhere.
 */
export function LiveDesign({ card, name, screen, run = 0, className }: { card: Card; name: string; screen: Screen; /** Raise it to play the design again from the start. */ run?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0);
  const { w, h } = SCREENS[screen];
  /** The page that has booted. Until it matches, the design's poster holds its place. */
  const [ready, setReady] = useState("");
  const page = `${card.preset}-${screen}-${run}`;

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
    const send = () => frame.current?.contentWindow?.postMessage({ type: "invite-preview", card, party: SAMPLE_PARTY }, window.location.origin);
    const onReady = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== "invite-preview-ready") return;
      send();
      setReady(page);
    };
    window.addEventListener("message", onReady);
    // The page may have asked before this one was listening. It answers the first card it gets, so sending is enough.
    send();
    return () => window.removeEventListener("message", onReady);
  }, [card, page]);

  // Openings are short, so they start when the page is uncovered, not while the poster still hides it.
  useEffect(() => {
    if (ready === page) frame.current?.contentWindow?.postMessage({ type: "invite-preview-play" }, window.location.origin);
  }, [ready, page]);

  return (
    <div ref={box} className={cn("relative w-full overflow-hidden", className)} style={{ aspectRatio: `${w} / ${h}`, backgroundColor: `color-mix(in oklab, ${fieldFor(card.preset, card.look)} 80%, black)` }}>
      {/* Isolated, so none of the poster's own layers can rise above the live page; gone once that page covers it. */}
      <div aria-hidden className={cn("absolute inset-0 isolate grid place-items-center transition-opacity delay-(--duration-slow) duration-(--duration-slow)", ready === page && "opacity-0")}>
        <InvitationThumb card={card} size="lg" className="h-full w-auto max-w-none" />
      </div>
      <iframe
        key={page}
        ref={frame}
        title={`${name} on a ${screen}, with sample names`}
        src={src}
        className={cn("ph-no-capture absolute left-0 top-0 origin-top-left border-0 transition-opacity duration-(--duration-slow)", ready === page ? "opacity-100" : "opacity-0")}
        style={{ width: w, height: h, transform: `scale(${scale})` }}
      />
    </div>
  );
}
