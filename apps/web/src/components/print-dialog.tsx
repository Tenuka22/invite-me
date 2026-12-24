import { useQuery } from "@tanstack/react-query";
import { Download, Printer, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { PX_PER_MM, SIZES, SheetPreview, encodePrintJob, layoutFor, type PrintPayload, type SizeId } from "@/components/print-sheet";
import { PrintSkeleton } from "@/components/skeletons";
import { toast } from "@invite-me/ui/components/toast";
import { Button, Dialog, DialogContent, EmptyState, Field, SegmentedControl, Select, Switch } from "@invite-me/ui/components";
import { makePrintPdf } from "@/lib/print-pdf";
import type { GuestPartyView } from "@/presets/types";
import { orpc } from "@/utils/orpc";

const SIZE_OPTIONS = (Object.keys(SIZES) as SizeId[]).map((s) => ({ value: s, label: s.toUpperCase() }));
const DIRECTION_OPTIONS = [
  { value: "portrait", label: "Portrait", icon: <RectangleVertical className="size-5" aria-hidden /> },
  { value: "landscape", label: "Landscape", icon: <RectangleHorizontal className="size-5" aria-hidden /> },
];

/**
 * Prints the job through a hidden copy of `/print-sheet`.
 * The print starts only once that page has drawn every card (`body[data-ready]`), so the artwork
 * and fonts are in place before the browser takes its snapshot of the page.
 */
function printJob(job: PrintPayload, signal: AbortSignal): Promise<void> {
  const { pageW, pageH } = layoutFor(job);
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const frame = document.createElement("iframe");
  frame.title = "Print job";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = `position:fixed;left:-10000px;top:0;border:0;width:${pageW * PX_PER_MM}px;height:${pageH * PX_PER_MM}px`;

  const started = Date.now();
  let poll = 0;
  const cleanup = () => {
    window.clearInterval(poll);
    signal.removeEventListener("abort", onAbort);
    frame.remove();
  };
  const onAbort = () => {
    cleanup();
    reject(new DOMException("Printing was cancelled", "AbortError"));
  };
  poll = window.setInterval(() => {
    const win = frame.contentWindow;
    if (win && frame.contentDocument?.body?.hasAttribute("data-ready")) {
      window.clearInterval(poll);
      win.addEventListener(
        "afterprint",
        () => {
          cleanup();
          resolve();
        },
        { once: true },
      );
      win.focus();
      win.print();
    } else if (Date.now() - started > 45_000) {
      cleanup();
      reject(new Error("The card took too long to draw. Try Download PDF instead."));
    }
  }, 150);
  signal.addEventListener("abort", onAbort, { once: true });
  document.body.append(frame);
  frame.src = `/print-sheet#${encodePrintJob(job)}`;
  return promise;
}

/** Print or save the invitation as a PDF. Preview on the left, the paper and whose card on the right. */
export function PrintDialog({
  invitationId,
  open,
  onOpenChange,
  guestId,
}: {
  invitationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guestId?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Print or save as PDF"
        description="Fonts and colours are kept exactly as you see them."
        size="xl"
      >
        <PrintStudio invitationId={invitationId} guestId={guestId} active={open} />
      </DialogContent>
    </Dialog>
  );
}

/** The print workspace: the real paper shape on the left; whose card, size, direction and how to print on the right. */
export function PrintStudio({ invitationId, guestId, active = true }: { invitationId: string; guestId?: string; active?: boolean }) {
  const invitation = useQuery({ ...orpc.invitations.get.queryOptions({ input: { id: invitationId } }), enabled: active });
  const guests = useQuery({ ...orpc.parties.list.queryOptions({ input: { eventId: invitationId } }), enabled: active });
  const [size, setSize] = useState<SizeId>("a5");
  const [landscape, setLandscape] = useState(false);
  const [marks, setMarks] = useState(false);
  const [who, setWho] = useState<string>(guestId ?? "blank");
  /** The page being drawn for the PDF, or null when none is. */
  const [page, setPage] = useState<number | null>(null);
  const [printing, setPrinting] = useState(false);
  const printCancel = useRef<AbortController | null>(null);
  const pdfCancel = useRef<AbortController | null>(null);

  useEffect(() => {
    if (active) setWho(guestId ?? "blank");
  }, [active, guestId]);

  // Leaving the page (or closing the dialog) cancels a print or a PDF that is still drawing.
  useEffect(
    () => () => {
      printCancel.current?.abort();
      pdfCancel.current?.abort();
    },
    [],
  );

  const card = invitation.data?.card;
  const people = guests.data;
  const sheets = useMemo<(GuestPartyView | null)[]>(() => {
    const list = people ?? [];
    const chosen = who === "all" ? list : list.filter((p) => p.id === who);
    if (who === "blank" || chosen.length === 0) return [null];
    return chosen.map((p) => ({ displayName: p.displayName, ageGroup: p.ageGroup, seats: p.seats, seatLabel: p.seatLabel, rules: p.rules, locale: p.locale }));
  }, [people, who]);

  const layout = layoutFor({ size, landscape, marks });

  const options = [
    { value: "blank", label: "Blank template" },
    ...(people && people.length > 0
      ? [{ value: "all", label: "All guests, one page each" }, ...people.map((p) => ({ value: p.id, label: p.displayName }))]
      : []),
  ];
  const selectValue = options.some((o) => o.value === who) ? who : "blank";

  async function download() {
    if (!card) return;
    const controller = new AbortController();
    pdfCancel.current = controller;
    setPage(1);
    try {
      const pdf = await makePrintPdf({ size, landscape, marks, card, parties: sheets }, setPage, controller.signal);
      const url = URL.createObjectURL(pdf);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${card.name1}-${card.name2}-${size}.pdf`.replace(/\s+/g, "-");
      a.click();
      // Safari starts the download after this turn, so the address has to outlive it.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      toast.success("Your PDF is ready");
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error("Could not make the PDF", { description: error instanceof Error ? error.message : "Try Print instead." });
      }
    } finally {
      setPage(null);
    }
  }

  async function printHere() {
    if (!card) return;
    const controller = new AbortController();
    printCancel.current = controller;
    setPrinting(true);
    try {
      await printJob({ size, landscape, marks, card, parties: sheets }, controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error("Could not print", { description: error instanceof Error ? error.message : "Try Download PDF instead." });
      }
    } finally {
      setPrinting(false);
    }
  }

  const ready = Boolean(card);

  return (
    <>
      {invitation.isError ? (
        <EmptyState title="We can't open that invitation" description="It may have been deleted." action={<Button variant="secondary" onClick={() => void invitation.refetch()}>Retry</Button>} />
      ) : !card ? (
        <PrintSkeleton />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,24rem)] lg:gap-10">
          <div className="grid min-w-0 gap-3 lg:sticky lg:top-24 lg:self-start">
            <SheetPreview
              card={card}
              party={sheets[0] ?? null}
              {...layout}
              marks={marks}
              className="h-[min(60vh,40rem)] lg:h-[min(72vh,52rem)]"
            />
            <p className="text-center text-label text-text-muted">
              {SIZES[size].label}, {landscape ? "landscape" : "portrait"}, {SIZES[size].w} × {SIZES[size].h} mm
            </p>
            {sheets.length > 1 ? <p className="text-center text-label text-text-muted">Showing the first of {sheets.length} pages</p> : null}
          </div>

          <div className="grid min-w-0 gap-6">
            <Field
              label="Whose card"
              description={
                guests.isError
                  ? "We couldn't load your guests. You can still print a blank template."
                  : people && people.length === 0
                    ? "Add guests to print a card with their name. A blank template leaves a line to write the name by hand."
                    : "A blank template leaves a line to write the name by hand."
              }
            >
              <Select value={selectValue} onValueChange={setWho} options={options} aria-label="Whose card" />
            </Field>
            <Field label="Paper size" description={`${SIZES[size].w} × ${SIZES[size].h} mm`}>
              <SegmentedControl aria-label="Paper size" value={size} onValueChange={(v) => setSize(v as SizeId)} options={SIZE_OPTIONS} />
            </Field>
            <Field label="Direction">
              <SegmentedControl aria-label="Direction" value={landscape ? "landscape" : "portrait"} onValueChange={(v) => setLandscape(v === "landscape")} options={DIRECTION_OPTIONS} />
            </Field>
            <Switch checked={marks} onCheckedChange={setMarks} label="Bleed and crop marks" description="For print shops: 3 mm of colour past the edge and cut marks." />

            <section aria-labelledby="print-how" className="grid gap-2 border-t border-border pt-5">
              <h2 id="print-how" className="font-ceremony text-title">
                Printing at home
              </h2>
              <ol className="grid list-decimal gap-1.5 pl-5 text-label text-text-muted">
                <li>Paper: {SIZES[size].label}, {landscape ? "landscape" : "portrait"}.</li>
                <li>Scale: 100%. Do not fit to page.</li>
                <li>Margins: none. Colours print as drawn.</li>
              </ol>
            </section>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <Button variant="secondary" disabled={!ready || printing} loading={printing} onClick={() => void printHere()} icon={<Printer className="size-5" aria-hidden />}>
                Print
              </Button>
              <Button loading={page !== null} disabled={!ready} onClick={() => void download()} icon={<Download className="size-5" aria-hidden />}>
                {page === null ? "Download PDF" : sheets.length > 1 ? `Making page ${page} of ${sheets.length}` : "Making the PDF"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
