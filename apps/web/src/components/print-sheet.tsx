import type { Card } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";

import { PrintCover } from "@/components/print-cover";
import { PX_PER_MM, type PrintLayout, type PrintPayload, type Side, pagesFor, placements } from "@/lib/print-layout";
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

/** A page ready to draw: its covers or its cards, in place. */
export type PrintedPage = { side: Side; cards: PlacedCard[] };

/** Every page of a job, in the order it prints. */
export function printedPages(layout: PrintLayout, { parties, perPage, covers }: Pick<PrintPayload, "parties" | "perPage" | "covers">): PrintedPage[] {
  return pagesFor(parties.length, perPage, covers).map((page) => ({
    side: page.side,
    cards: placements(layout, page).map(({ index, x, y }) => ({ party: parties[index], x, y })),
  }));
}

const GAP = 16;
const LABEL = 24;

/**
 * The paper at the largest size its stage allows. A spread is what the guest gets: a page of cards, or a page of
 * covers beside the page of their cards. Only the spread on show and its two neighbours are mounted, so the arrows
 * answer at once and the rest of the list draws nothing. Arrow keys step through while the preview has focus.
 */
export function SheetPreview({
  card,
  layout,
  spreads,
  spread,
  onSpread,
  className = "",
}: {
  card: Card;
  layout: PrintLayout;
  spreads: PrintedPage[][];
  spread: number;
  onSpread: (spread: number) => void;
  className?: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 0, stacked: false });
  const paperW = layout.pageW * PX_PER_MM;
  const paperH = layout.pageH * PX_PER_MM;
  const pair = (spreads[0]?.length ?? 1) > 1;

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = el;
      const beside = pair ? Math.min((w - GAP) / 2 / paperW, (h - LABEL) / paperH) : Math.min(w / paperW, h / paperH);
      const stacked = pair ? Math.min(w / paperW, ((h - GAP) / 2 - LABEL) / paperH) : 0;
      setFit({ scale: Math.max(0, beside, stacked), stacked: stacked > beside });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [paperW, paperH, pair]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (step === 0 || spread + step < 0 || spread + step >= spreads.length) return;
    e.preventDefault();
    onSpread(spread + step);
  };

  const { scale, stacked } = fit;
  const mounted = [spread - 1, spread, spread + 1].filter((i) => i >= 0 && i < spreads.length);

  return (
    <div
      ref={stage}
      tabIndex={0}
      role="group"
      aria-label="Preview of the printed sheets"
      onKeyDown={onKeyDown}
      className={cn("grid min-w-0 place-items-center outline-none focus-visible:outline-2 focus-visible:outline-offset-4", className)}
    >
      {scale > 0
        ? mounted.map((i) => (
            <div key={i} className={cn("flex", stacked && "flex-col", i !== spread && "hidden")} style={{ gap: GAP }}>
              {spreads[i].map((page) => (
                <figure key={page.side} className="shrink-0">
                  {pair ? (
                    <figcaption className="text-center text-label text-text-muted" style={{ height: LABEL }}>
                      {page.side === "cover" ? "Cover" : "Card"}
                    </figcaption>
                  ) : null}
                  <div style={{ width: paperW * scale, height: paperH * scale }}>
                    <div className="origin-top-left" style={{ width: paperW, height: paperH, transform: `scale(${scale})` }}>
                      <Sheet card={card} layout={layout} page={page} last />
                    </div>
                  </div>
                </figure>
              ))}
            </div>
          ))
        : null}
    </div>
  );
}

/** A full page: every cover or card on it, then the cut lines or crop marks. */
export function Sheet({ card, layout, page, last }: { card: Card; layout: PrintLayout; page: PrintedPage; last: boolean }) {
  const mm = (n: number) => `${n}mm`;
  const { pageW, pageH, artW, artH, inset, bleed, cuts } = layout;
  const tick = "absolute bg-crop";
  return (
    <div
      className={`print-sheet relative mx-auto mb-6 bg-paper print:mb-0 ${last ? "" : "print:break-after-page"} shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)]`}
      style={{ width: mm(pageW), height: mm(pageH) }}
    >
      {page.cards.map((c, i) =>
        page.side === "cover" ? (
          <PrintCover key={i} card={card} party={c.party} className="absolute" style={{ left: mm(c.x), top: mm(c.y), width: mm(artW), height: mm(artH) }} />
        ) : (
          <CardArt key={i} card={card} party={c.party} x={c.x} y={c.y} w={artW} h={artH} />
        ),
      )}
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
  /** Until the artwork has booted the sheet is plain paper, not the grey of an empty page. */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const message = { type: "invite-preview", card, party };
    const onReady = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.data?.type !== "invite-preview-ready") return;
      frame.current?.contentWindow?.postMessage(message, window.location.origin);
      setReady(true);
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
      className={cn("absolute border-0", !ready && "opacity-0")}
      style={{ left: `${x}mm`, top: `${y}mm`, width: `${w}mm`, height: `${h}mm` }}
    />
  );
}
