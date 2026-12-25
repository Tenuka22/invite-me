import { type PrintPayload, PX_PER_MM, layoutFor, paginate } from "@/lib/print-layout";
import type { GuestPartyView } from "@/presets/types";

import { type PdfPage, type PdfPicture, writePdf } from "./pdf";

const DOTS_PER_INCH = 300;
const CARD_TIMEOUT_MS = 60_000;

/** What the hidden card answers once it has drawn itself. */
export type PictureReply = { type: "invite-preview-picture"; id: number } & ({ jpeg: ArrayBuffer; width: number; height: number } | { error: string });

/**
 * Makes the PDF in this browser. One hidden card, laid out at the paper's real size, takes each guest in
 * turn and draws itself; the pictures become the pages. Nothing is sent anywhere.
 */
export async function makePrintPdf(job: PrintPayload, onProgress: (drawn: number) => void, signal: AbortSignal): Promise<Blob> {
  const layout = layoutFor(job);
  const frame = document.createElement("iframe");
  frame.title = "PDF pages";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  // Off to the side, not hidden: a hidden page has no layout to draw.
  frame.style.cssText = `position:fixed;left:-10000px;top:0;border:0;width:${layout.artW * PX_PER_MM}px;height:${layout.artH * PX_PER_MM}px`;

  /** Sends to the card and waits for the answer `match` accepts, asking again while the card is still waking up. */
  function ask<T>(message: object, match: (data: { type?: string; id?: number }) => T | undefined, repeat: boolean): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const send = () => frame.contentWindow?.postMessage(message, window.location.origin);
      const done = () => {
        window.removeEventListener("message", onMessage);
        signal.removeEventListener("abort", onAbort);
        window.clearInterval(again);
        window.clearTimeout(timeout);
      };
      const onMessage = (e: MessageEvent) => {
        if (e.source !== frame.contentWindow || e.origin !== window.location.origin) return;
        const answer = match(e.data);
        if (answer === undefined) return;
        done();
        resolve(answer);
      };
      const onAbort = () => {
        done();
        reject(new DOMException("Cancelled", "AbortError"));
      };
      const again = repeat ? window.setInterval(send, 400) : 0;
      const timeout = window.setTimeout(() => {
        done();
        reject(new Error("The card took too long to draw. Try again, or use Print."));
      }, CARD_TIMEOUT_MS);
      window.addEventListener("message", onMessage);
      signal.addEventListener("abort", onAbort);
      if (signal.aborted) onAbort();
      else send();
    });
  }

  const card = (party: GuestPartyView | null) => ({ type: "invite-preview", card: job.card, party });
  document.body.append(frame);
  try {
    frame.src = `/preview/${job.card.preset}?print=1`;
    // The card says "ready" when it wakes and again when the first content reaches it.
    await ask(card(job.parties[0] ?? null), (data) => (data?.type === "invite-preview-ready" ? true : undefined), true);
    const pages: PdfPage[] = [];
    let drawn = 0;
    for (const group of paginate(job.parties.length, job.perPage)) {
      const pictures: PdfPicture[] = [];
      for (const id of group) {
        drawn += 1;
        onProgress(drawn);
        frame.contentWindow?.postMessage(card(job.parties[id]), window.location.origin);
        const reply = await ask(
          { type: "invite-preview-draw", id, scale: DOTS_PER_INCH / 96 },
          (data) => (data?.type === "invite-preview-picture" && data.id === id ? (data as PictureReply) : undefined),
          false,
        );
        if ("error" in reply) throw new Error(reply.error);
        pictures.push({ jpeg: new Uint8Array(reply.jpeg), pixelW: reply.width, pixelH: reply.height });
      }
      pages.push({ pictures });
    }
    return writePdf(pages, layout);
  } finally {
    frame.remove();
  }
}
