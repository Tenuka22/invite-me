import type { Card } from "@invite-me/api/invites/card";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { PrintCover } from "@/components/print-cover";
import { PrintStyle, Sheet, decodePrintJob, printedPages } from "@/components/print-sheet";
import { type PrintPayload, layoutFor } from "@/lib/print-layout";
import type { GuestPartyView } from "@/presets/types";

/**
 * The sheets exactly as they print, with the job in the URL fragment (`#<base64url json>`). It is
 * printed from a hidden iframe, and the fragment never reaches a server. The page sets `data-ready` on the body once every card has drawn.
 * `?cover=1` is one cover filling the window instead, which draws itself for the PDF as `/preview` does for a card.
 */
export const Route = createFileRoute("/print-sheet")({
  ssr: false,
  validateSearch: z.object({ cover: z.coerce.boolean().optional() }),
  head: () => ({ meta: [{ title: "Print" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: PrintPage,
});

function PrintPage() {
  return Route.useSearch().cover ? <CoverFrame /> : <PrintSheet />;
}

/** Speaks the same messages as `/preview`: takes the card and guest, says it is ready, and answers with its picture. */
function CoverFrame() {
  const [content, setContent] = useState<{ card: Card; party: GuestPartyView | null } | null>(null);
  useEffect(() => {
    let heard = false;
    const post = (message: object, transfer: Transferable[] = []) => window.parent.postMessage(message, window.location.origin, transfer);
    const draw = async ({ id, scale }: { id: number; scale: number }) => {
      try {
        const { drawPage } = await import("@/lib/card-picture");
        const picture = await drawPage(scale);
        post({ type: "invite-preview-picture", id, ...picture }, [picture.jpeg]);
      } catch (error) {
        post({ type: "invite-preview-picture", id, error: error instanceof Error ? error.message : "The cover could not be drawn." });
      }
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "invite-preview-draw") void draw(e.data);
      if (e.data?.type !== "invite-preview") return;
      setContent({ card: e.data.card, party: e.data.party });
      // Once, when the first content arrives: a second "ready" would mean the page had started over.
      if (!heard) post({ type: "invite-preview-ready" });
      heard = true;
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  // `stage` is what `drawPage` takes the picture of.
  return content ? (
    <div className="stage h-dvh w-full">
      <PrintCover card={content.card} party={content.party} className="size-full" />
    </div>
  ) : null;
}

function PrintSheet() {
  const [job, setJob] = useState<PrintPayload | null>(null);
  useEffect(() => setJob(decodePrintJob(window.location.hash)), []);

  // Covers are part of this page; each card is a page of its own that has to wake up first.
  const cards = !job || job.covers === "only" ? 0 : job.parties.length;
  useEffect(() => {
    if (!job) return;
    const awake = new Set<MessageEventSource | null>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    const settle = async () => {
      // Every card has asked for its content; give the pictures, the fonts and the first paint a moment.
      await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined)));
      await document.fonts.ready;
      if (live) timer = setTimeout(() => document.body.setAttribute("data-ready", "1"), 1200);
    };
    const onReady = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "invite-preview-ready" || awake.has(e.source)) return;
      awake.add(e.source);
      if (awake.size === cards) void settle();
    };
    window.addEventListener("message", onReady);
    if (cards === 0) void settle();
    return () => {
      live = false;
      window.removeEventListener("message", onReady);
      clearTimeout(timer);
    };
  }, [job, cards]);

  if (!job) return null;
  const layout = layoutFor(job);
  const pages = printedPages(layout, job);
  return (
    <div>
      <PrintStyle pageW={layout.pageW} pageH={layout.pageH} />
      {pages.map((page, i) => (
        <Sheet key={i} card={job.card} layout={layout} page={page} last={i === pages.length - 1} />
      ))}
    </div>
  );
}
