import type { Card } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";

import { PX_PER_MM, type PrintLayout, type PrintPayload } from "@/lib/print-layout";
import type { GuestPartyView } from "@/presets/types";

/** A print job as the `/print-sheet` URL fragment: base64url of its JSON. */
export function encodePrintJob(job: PrintPayload): string {
  let binary = "";
  for (const byte of new TextEncoder().encode(JSON.stringify(job))) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The job in a `/print-sheet` fragment, or null when the fragment is not one. */
export function decodePrintJob(hash: string): PrintPayload | null {
  try {
    const b64 = hash.replace(/^#/, "").replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as PrintPayload;
  } catch {
    return null;
  }
}

/** The `@page` and print rules for a sheet size. Colours and sizes are printed exactly as drawn. */
export function PrintStyle({ pageW, pageH }: { pageW: number; pageH: number }) {
  return (
    <style>{`
      @page { size: ${pageW}mm ${pageH}mm; margin: 0; }
      @media print {
        html, body { margin: 0 !important; background: var(--color-paper) !important; }
        /* Colours print as drawn, whether or not the visitor ticks "Background graphics". */
        html, body, body * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .print-sheet { box-shadow: none !important; margin: 0 !important; }
      }
    `}</style>
  );
}

/** One card on a sheet: who it is for (null is a blank card) and where it sits, in millimetres. */
export type PlacedCard = { party: GuestPartyView | null; x: number; y: number };

/**
 * The paper at the largest size its stage allows, so it fills the column. Only the page on show and
 * its two neighbours are mounted, so the arrows answer at once and the rest of the list draws nothing.
 * Left and right (and up and down) arrow keys step through the pages while the preview has focus.
 */
export function SheetPreview({
  card,
  layout,
  pages,
  page,
  onPage,
  className = "",
}: {
  card: Card;
  layout: PrintLayout;
  pages: PlacedCard[][];
  page: number;
  onPage: (page: number) => void;
  className?: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const paperW = layout.pageW * PX_PER_MM;
  const paperH = layout.pageH * PX_PER_MM;

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setScale(Math.max(0, Math.min(el.clientWidth / paperW, el.clientHeight / paperH)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [paperW, paperH]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (step === 0 || page + step < 0 || page + step >= pages.length) return;
    e.preventDefault();
    onPage(page + step);
  };

  const mounted = [page - 1, page, page + 1].filter((i) => i >= 0 && i < pages.length);

  return (
    <div
      ref={stage}
      tabIndex={0}
      role="group"
      aria-label="Preview of the printed sheets"
      onKeyDown={onKeyDown}
      className={cn("relative grid min-w-0 place-items-center outline-none focus-visible:outline-2 focus-visible:outline-offset-4", className)}
    >
      {scale > 0 ? (
        <div className="relative" style={{ width: paperW * scale, height: paperH * scale }}>
          {mounted.map((i) => (
            <div
              key={i}
              hidden={i !== page}
              className="absolute left-0 top-0 origin-top-left"
              style={{ width: paperW, height: paperH, transform: `scale(${scale})` }}
            >
              <Sheet card={card} layout={layout} cards={pages[i]} last />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** A full page: every card on it, then the cut lines or crop marks. */
export function Sheet({ card, layout, cards, last }: { card: Card; layout: PrintLayout; cards: PlacedCard[]; last: boolean }) {
  const mm = (n: number) => `${n}mm`;
  const { pageW, pageH, artW, artH, inset, bleed, cuts } = layout;
  const tick = "absolute bg-crop";
  return (
    <div
      className={`print-sheet relative mx-auto mb-6 bg-paper print:mb-0 ${last ? "" : "print:break-after-page"} shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)]`}
      style={{ width: mm(pageW), height: mm(pageH) }}
    >
      {cards.map((c, i) => (
        <CardArt key={i} card={card} party={c.party} x={c.x} y={c.y} w={artW} h={artH} />
      ))}
      {cuts.map((c) => {
        const vertical = c.x1 === c.x2;
        return (
          <span
            key={`${c.x1}-${c.y1}-${c.x2}-${c.y2}`}
            className={cn("absolute border-crop border-dashed", vertical ? "border-l-[0.25pt]" : "border-t-[0.25pt]")}
            style={{ left: mm(c.x1), top: mm(c.y1), width: mm(c.x2 - c.x1), height: mm(c.y2 - c.y1) }}
          />
        );
      })}
      {bleed > 0 ? (
        <>
          {/* crop marks sit in the margin, clear of the bleed */}
          {[inset + 3, pageH - inset - 3].flatMap((y) => [
            <span key={`h-l-${y}`} className={tick} style={{ left: mm(1), top: mm(y), width: mm(inset - 1), height: "0.25pt" }} />,
            <span key={`h-r-${y}`} className={tick} style={{ right: mm(1), top: mm(y), width: mm(inset - 1), height: "0.25pt" }} />,
          ])}
          {[inset + 3, pageW - inset - 3].flatMap((x) => [
            <span key={`v-t-${x}`} className={tick} style={{ top: mm(1), left: mm(x), height: mm(inset - 1), width: "0.25pt" }} />,
            <span key={`v-b-${x}`} className={tick} style={{ bottom: mm(1), left: mm(x), height: mm(inset - 1), width: "0.25pt" }} />,
          ])}
        </>
      ) : null}
    </div>
  );
}

/** One card's artwork, drawn by the preview page and sent its party. Blank cards get no party. */
function CardArt({ card, party, x, y, w, h }: { card: Card; party: GuestPartyView | null; x: number; y: number; w: number; h: number }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const message = { type: "invite-preview", card, party };
    const onReady = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data?.type === "invite-preview-ready") frame.current?.contentWindow?.postMessage(message, window.location.origin);
    };
    window.addEventListener("message", onReady);
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
    return () => window.removeEventListener("message", onReady);
  }, [card, party, w, h]);
  return (
    <iframe
      ref={frame}
      key={`${card.preset}-${w}-${h}`}
      title="Card artwork"
      src={`/preview/${card.preset}?print=1`}
      className="absolute border-0"
      style={{ left: `${x}mm`, top: `${y}mm`, width: `${w}mm`, height: `${h}mm` }}
    />
  );
}
