import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { PrintStyle, Sheet, decodePrintJob } from "@/components/print-sheet";
import { type PrintPayload, layoutFor, paginate, placements } from "@/lib/print-layout";

/**
 * The sheets exactly as they print, with the job in the URL fragment (`#<base64url json>`). It is
 * printed from a hidden iframe, and the fragment never reaches a server. The page sets `data-ready` on the body once every card has drawn.
 */
export const Route = createFileRoute("/print-sheet")({
  ssr: false,
  head: () => ({ meta: [{ title: "Print" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: PrintSheet,
});

function PrintSheet() {
  const [job, setJob] = useState<PrintPayload | null>(null);
  useEffect(() => setJob(decodePrintJob(window.location.hash)), []);

  const count = job?.parties.length ?? 0;
  useEffect(() => {
    if (!job) return;
    let ready = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onReady = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "invite-preview-ready") return;
      if (++ready < count) return;
      // Every card has asked for its content; give the fonts and the first paint a moment.
      void document.fonts.ready.then(() => {
        timer = setTimeout(() => document.body.setAttribute("data-ready", "1"), 1200);
      });
    };
    window.addEventListener("message", onReady);
    return () => {
      window.removeEventListener("message", onReady);
      clearTimeout(timer);
    };
  }, [job, count]);

  if (!job) return null;
  const layout = layoutFor(job);
  const pages = paginate(count, job.perPage);
  return (
    <div>
      <PrintStyle pageW={layout.pageW} pageH={layout.pageH} />
      {pages.map((page, i) => (
        <Sheet
          key={i}
          card={job.card}
          layout={layout}
          cards={placements(layout, page).map(({ index, x, y }) => ({ party: job.parties[index], x, y }))}
          last={i === pages.length - 1}
        />
      ))}
    </div>
  );
}
