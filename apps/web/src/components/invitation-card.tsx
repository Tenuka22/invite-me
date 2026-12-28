import { type Card, honourees } from "@invite-me/api/invites/card";
import { cardDateParts, type PresetId } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { useEffect, useRef, useState } from "react";

import { InvitationThumb } from "@/components/invitation-thumb";
import type { GuestPartyView } from "@/presets/types";

/** Title the host sees for an invitation: the couple's names, or whose birthday it is. */
export function invitationTitle(card: Card) {
  return honourees(card).map(titleCase).join(" & ");
}

export function titleCase(text: string) {
  return text.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

export function invitationDate(card: Card) {
  return `${titleCase(cardDateParts(card.date).weekday)}, ${shortDate(card)}`;
}

/** The day without its weekday, for narrow places. */
export function shortDate(card: Card) {
  const d = cardDateParts(card.date);
  return `${d.day} ${titleCase(d.month)} ${d.year}`;
}

/** The viewport the artwork is laid out in, in CSS px. Every size of the card is this, scaled. */
const REFERENCE_WIDTH = 390;
/** Width over height of the standard card: a tall phone screen. Print uses the paper's own ratio. */
export const CARD_ASPECT = 9 / 16;

/** Static tone behind each design until its artwork has booted. Standard cards show the design's poster on top of it. */
const TONE: Record<PresetId, string> = {
  "traditional-golden-caller": "#0e3d30",
  dumbara: "#f4e7c9",
  sandakada: "#eaa62c",
  "mal-uyana": "#5a7550",
  "beira-dusk": "#1d3a4e",
  "ceylon-block-print": "oklch(0.93 0.025 75)",
  "sanni-tiles": "#0c6b71",
  "poppy-press": "oklch(0.85 0.025 65)",
  "palace-doors": "oklch(0.4 0.12 15)",
  "ran-poruwa": "#b3251b",
  nelum: "#f8f0e6",
  "mayura-raathri": "#0b1430",
  field: "#a4c9e4",
  kite: "#0b3f78",
  bloom: "#14301c",
  handa: "#0d1c38",
  jambu: "#fbf3e4",
  cheers: "#f7cfd6",
  bow: "#f9dbe1",
  "little-racer": "#f7f0df",
  "ribbon-cake": "#0b4f57",
  "podi-aliya": "#ffc926",
  papare: "#4a1d96",
};

/**
 * THE invitation card. Thumbnails, the edit preview, the print preview and the full-preview dialog
 * all render this, so they can never disagree: it shows the design's own artwork (the guest page,
 * without buttons or motion) laid out once at a reference size and scaled with a CSS transform.
 *
 * The artwork sizes itself from its viewport, so it runs in an iframe whose size is the reference
 * size. Off-screen cards are not mounted until they scroll near, which keeps long lists light.
 */
export function InvitationCard({
  card,
  party = null,
  aspect = CARD_ASPECT,
  mode = "view",
  label,
  className,
}: {
  card: Card;
  party?: GuestPartyView | null;
  /** Width over height. Leave it for the standard card; pass the paper ratio for print. */
  aspect?: number;
  /** `print` leaves a blank "Invited" line to write on when no guest is given. */
  mode?: "view" | "print";
  /** Accessible description; defaults to the couple's names. */
  label?: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const height = REFERENCE_WIDTH / aspect;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / REFERENCE_WIDTH);
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const seen = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: "300px" });
    seen.observe(el);
    return () => {
      resize.disconnect();
      seen.disconnect();
    };
  }, []);

  // The artwork asks for its content when it has booted; answer, and again whenever the card changes.
  useEffect(() => {
    if (!near) return;
    const send = () => frame.current?.contentWindow?.postMessage({ type: "invite-preview", card, party }, window.location.origin);
    const onReady = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.data?.type !== "invite-preview-ready") return;
      send();
      setReady(true);
    };
    window.addEventListener("message", onReady);
    send();
    // A "ready" posted before this listener attached (a fast or cached frame, a slow hydration) would
    // leave the card blank, so keep offering the content until the frame has taken it.
    let tries = 0;
    const retry = window.setInterval(() => {
      if (ready || ++tries > 20) return window.clearInterval(retry);
      send();
    }, 500);
    return () => {
      window.removeEventListener("message", onReady);
      window.clearInterval(retry);
    };
  }, [near, card, party, ready]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={label ?? `Invitation card for ${invitationTitle(card)}`}
      className={cn("paper w-full overflow-hidden bg-sunken", className)}
      style={{ aspectRatio: String(aspect) }}
    >
      <div aria-hidden className={cn("absolute inset-0 transition-opacity duration-(--duration-base)", ready ? "opacity-0" : "opacity-100")} style={{ background: TONE[card.preset] }}>
        {aspect === CARD_ASPECT ? <InvitationThumb card={card} className="w-full" /> : null}
      </div>
      {near ? (
        <iframe
          ref={frame}
          key={`${card.preset}-${mode}-${aspect}`}
          title=""
          aria-hidden
          tabIndex={-1}
          onLoad={() => frame.current?.contentWindow?.postMessage({ type: "invite-preview", card, party }, window.location.origin)}
          src={`/preview/${card.preset}?${mode === "print" ? "print=1" : "lite=1"}`}
          className={cn("ph-no-capture pointer-events-none absolute left-0 top-0 origin-top-left border-0 transition-opacity duration-(--duration-base)", ready ? "opacity-100" : "opacity-0")}
          style={{ width: REFERENCE_WIDTH, height, transform: `scale(${scale})` }}
        />
      ) : null}
    </div>
  );
}
