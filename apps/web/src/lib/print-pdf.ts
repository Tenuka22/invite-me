import { type PrintLayout, type PrintPayload, PX_PER_MM, type Side, layoutFor, pagesFor, placements } from "@/lib/print-layout";
import type { GuestPartyView } from "@/presets/types";

import { type PdfPage, type PdfPicture, writePdf } from "./pdf";

const DOTS_PER_INCH = 300;
const CARD_TIMEOUT_MS = 60_000;

/** What the hidden card answers once it has drawn itself. */
export type PictureReply = { type: "invite-preview-picture"; id: number } & ({ jpeg: ArrayBuffer; width: number; height: number } | { error: string });

/** A hidden page, laid out at the artwork's real size, that draws itself for one guest after another. */
class Painter {
  private readonly frame = document.createElement("iframe");
  private awake: Promise<unknown> | null = null;
  private asked = 0;
  /** How many times the page said "ready". One more while it draws means it started over and lost its guest. */
  private readies = 0;

  constructor(
    private readonly src: string,
    private readonly card: PrintPayload["card"],
    { artW, artH }: PrintLayout,
    private readonly signal: AbortSignal,
  ) {
    this.frame.title = "PDF pages";
    this.frame.setAttribute("aria-hidden", "true");
    this.frame.tabIndex = -1;
    // Off to the side, not hidden: a hidden page has no layout to draw.
    this.frame.style.cssText = `position:fixed;left:-10000px;top:0;border:0;width:${artW * PX_PER_MM}px;height:${artH * PX_PER_MM}px`;
  }

  async draw(party: GuestPartyView | null): Promise<PdfPicture> {
    const content = { type: "invite-preview", card: this.card, party };
    if (!this.awake) {
      window.addEventListener("message", this.onReady);
      document.body.append(this.frame);
      this.frame.src = this.src;
      this.awake = this.ask(content, (data) => (data?.type === "invite-preview-ready" ? true : undefined), true);
    }
    await this.awake;
    for (;;) {
      const before = this.readies;
      const id = this.asked++;
      this.frame.contentWindow?.postMessage(content, window.location.origin);
      const reply = await this.ask(
        { type: "invite-preview-draw", id, scale: DOTS_PER_INCH / 96 },
        (data) => (data?.type === "invite-preview-picture" && data.id === id ? (data as PictureReply) : data?.type === "invite-preview-ready" ? "again" : undefined),
        false,
      );
      // A page that starts over shows the design's sample couple until it is told the guest again.
      if (reply === "again" || this.readies !== before) continue;
      if ("error" in reply) throw new Error(reply.error);
      return { jpeg: new Uint8Array(reply.jpeg), pixelW: reply.width, pixelH: reply.height };
    }
  }

  remove() {
    window.removeEventListener("message", this.onReady);
    this.frame.remove();
  }

  private readonly onReady = (e: MessageEvent) => {
    if (e.source === this.frame.contentWindow && e.data?.type === "invite-preview-ready") this.readies++;
  };

  /** Sends to the page and waits for the answer `match` accepts, asking again while the page is still waking up. */
  private ask<T>(message: object, match: (data: { type?: string; id?: number }) => T | undefined, repeat: boolean): Promise<T> {
    const { frame, signal } = this;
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
}

/**
 * Makes the PDF in this browser: a hidden card and a hidden cover take each guest in turn, and their pictures
 * become the pages. Nothing is sent anywhere.
 */
export async function makePrintPdf(job: PrintPayload, onProgress: (drawn: number) => void, signal: AbortSignal): Promise<Blob> {
  const layout = layoutFor(job);
  const painters: Record<Side, Painter> = {
    card: new Painter(`/preview/${job.card.preset}?print=true`, job.card, layout, signal),
    cover: new Painter("/print-sheet?cover=true", job.card, layout, signal),
  };
  // Blank ones are all alike, so each side draws its blank once.
  const blanks: Partial<Record<Side, PdfPicture>> = {};
  try {
    const pages: PdfPage[] = [];
    let drawn = 0;
    for (const page of pagesFor(job.parties.length, job.perPage, job.covers)) {
      const pictures: PdfPage["pictures"] = [];
      for (const { index, x, y } of placements(layout, page)) {
        onProgress(++drawn);
        const party = job.parties[index];
        const picture = party ? await painters[page.side].draw(party) : (blanks[page.side] ??= await painters[page.side].draw(null));
        pictures.push({ ...picture, x, y });
      }
      pages.push({ pictures });
    }
    return writePdf(pages, layout);
  } finally {
    painters.card.remove();
    painters.cover.remove();
  }
}
