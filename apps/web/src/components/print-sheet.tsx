import type { Card } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import type { GuestPartyView } from "@/presets/types";

/** Trim sizes in millimetres, portrait. Landscape swaps them. */
export const SIZES = {
  a6: { label: "A6 card", w: 105, h: 148 },
  a5: { label: "A5 invitation", w: 148, h: 210 },
  a4: { label: "A4 poster", w: 210, h: 297 },
} as const;
export type SizeId = keyof typeof SIZES;

const BLEED = 3; // mm of artwork that goes past the cut line
const MARK_ZONE = 8; // mm of margin that holds the crop marks
export const PX_PER_MM = 96 / 25.4;

/** Everything the print page and the PDF need to agree on. */
export type PrintSpec = { size: SizeId; landscape: boolean; marks: boolean };
export type PrintPayload = PrintSpec & { card: Card; parties: (GuestPartyView | null)[] };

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

/** Page, artwork and crop-mark geometry in millimetres. */
export function layoutFor({ size, landscape, marks }: PrintSpec) {
  const trimW = landscape ? SIZES[size].h : SIZES[size].w;
  const trimH = landscape ? SIZES[size].w : SIZES[size].h;
  const art = marks ? BLEED : 0;
  const inset = marks ? MARK_ZONE - BLEED : 0;
  return {
    pageW: trimW + 2 * (art + inset),
    pageH: trimH + 2 * (art + inset),
    artW: trimW + 2 * art,
    artH: trimH + 2 * art,
    inset,
    bleed: art,
  };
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
        .print-sheet { zoom: 1 !important; box-shadow: none !important; margin: 0 !important; }
      }
    `}</style>
  );
}

/**
 * The real sheet, fitted inside a stage. The stage is the only surface: the paper is centred in it
 * at the largest scale that fits both its width and its height. It is the same component the browser
 * prints, so the preview cannot disagree with the paper.
 */
export function SheetPreview({
  card,
  party,
  pageW,
  pageH,
  artW,
  artH,
  inset,
  marks,
  className = "",
}: {
  card: Card;
  party: GuestPartyView | null;
  pageW: number;
  pageH: number;
  artW: number;
  artH: number;
  inset: number;
  marks: boolean;
  className?: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const paperW = pageW * PX_PER_MM;
  const paperH = pageH * PX_PER_MM;

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      const width = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const height = el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      setScale(Math.max(0, Math.min(width / paperW, height / paperH)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [paperW, paperH]);

  return (
    <div
      ref={stage}
      className={cn("relative grid min-w-0 place-items-center overflow-hidden rounded-lg bg-sunken p-4 md:p-6", className)}
    >
      {scale > 0 ? (
        <div className="relative" style={{ width: paperW * scale, height: paperH * scale }}>
          <div
            className="absolute left-0 top-0 origin-top-left [&_.print-sheet]:m-0"
            style={{ width: paperW, height: paperH, transform: `scale(${scale})` }}
          >
            <Sheet card={card} party={party} last pageW={pageW} pageH={pageH} artW={artW} artH={artH} inset={inset} marks={marks} fit={1} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function Sheet({
  card,
  party,
  last,
  pageW,
  pageH,
  artW,
  artH,
  inset,
  marks,
  fit,
}: {
  card: Card;
  party: GuestPartyView | null;
  last: boolean;
  pageW: number;
  pageH: number;
  artW: number;
  artH: number;
  inset: number;
  marks: boolean;
  fit: number;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const send = () =>
      frame.current?.contentWindow?.postMessage({ type: "invite-preview", card, party }, window.location.origin);
    const onReady = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data?.type === "invite-preview-ready") send();
    };
    window.addEventListener("message", onReady);
    send();
    return () => window.removeEventListener("message", onReady);
  }, [card, party, artW, artH]);
  const preset = card.preset;
  const mm = (n: number) => `${n}mm`;
  const tick = "absolute bg-crop";
  return (
    <div
      className={`print-sheet relative mx-auto mb-6 bg-paper print:mb-0 ${last ? "" : "print:break-after-page"} shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)]`}
      style={{ width: mm(pageW), height: mm(pageH), zoom: fit }}
    >
      <iframe
        ref={frame}
        key={`${preset}-${artW}-${artH}`}
        title="Card artwork"
        src={`/preview/${preset}?print=1`}
        className="absolute border-0"
        style={{ left: mm(inset), top: mm(inset), width: mm(artW), height: mm(artH) }}
      />
      {marks ? (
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
