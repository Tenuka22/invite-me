import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Printer, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { type GuestStatus, guestStatus, STATUS } from "@/components/guest-status";
import { type PlacedCard, SheetPreview, encodePrintJob } from "@/components/print-sheet";
import { PrintSkeleton } from "@/components/skeletons";
import { PX_PER_MM, SIZES, type PerPage, type PrintPayload, type SizeId, layoutFor, paginate, perPageOptions, placements } from "@/lib/print-layout";
import { makePrintPdf } from "@/lib/print-pdf";
import type { GuestPartyView } from "@/presets/types";
import { orpc } from "@/utils/orpc";
import { toast } from "@invite-me/ui/components/toast";
import {
  Button,
  Checkbox,
  Collapsible,
  Dialog,
  DialogContent,
  EmptyState,
  Field,
  FilterChips, NumberField,
  Pager,
  SearchField,
  SegmentedControl,
  Switch,
  usePages,
} from "@invite-me/ui/components";

const SIZE_OPTIONS = (Object.keys(SIZES) as SizeId[]).map((s) => ({ value: s, label: s.toUpperCase() }));
const DIRECTION_OPTIONS = [
  { value: "portrait", label: "Portrait", icon: <RectangleVertical className="size-5" aria-hidden /> },
  { value: "landscape", label: "Landscape", icon: <RectangleHorizontal className="size-5" aria-hidden /> },
];
const GUEST_ROWS = 25;

/** Quick picks: each one ticks exactly the guests in its group. */
const PICKS: { value: string; label: string; match: (status: GuestStatus) => boolean }[] = [
  { value: "all", label: "All", match: () => true },
  { value: "coming", label: "Coming", match: (s) => s === "confirmed" },
  { value: "no-reply", label: "No reply", match: (s) => s === "awaiting" || s === "not-opened" },
  { value: "not-sent", label: "Not sent", match: (s) => s === "not-shared" },
  { value: "in-person", label: "Invited in person", match: (s) => s === "in-person" },
];

const cards = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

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
    frame.remove();
  };
  const onAbort = () => {
    cleanup();
    reject(new DOMException("Print cancelled", "AbortError"));
  };
  poll = window.setInterval(() => {
    const doc = frame.contentDocument;
    if (!doc) return;
    if (doc.body?.dataset.ready !== undefined) {
      window.clearInterval(poll);
      signal.removeEventListener("abort", onAbort);
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      cleanup();
      resolve();
    } else if (Date.now() - started > 20_000) {
      signal.removeEventListener("abort", onAbort);
      cleanup();
      reject(new Error("The sheet took too long to draw."));
    }
  }, 150);
  signal.addEventListener("abort", onAbort, { once: true });
  document.body.append(frame);
  frame.src = `/print-sheet#${encodePrintJob(job)}`;
  return promise;
}

/** Print or save the invitation as a PDF. Preview on the left, the paper and whose cards on the right. */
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
      <DialogContent title="Print or save as PDF" description="Fonts and colours are kept exactly as you see them." size="xl">
        <PrintStudio invitationId={invitationId} guestId={guestId} active={open} />
      </DialogContent>
    </Dialog>
  );
}

/** The print workspace: the real paper on the left; whose cards, size, direction and how to print on the right. */
export function PrintStudio({ invitationId, guestId, active = true }: { invitationId: string; guestId?: string; active?: boolean }) {
  const invitation = useQuery({ ...orpc.invitations.get.queryOptions({ input: { id: invitationId } }), enabled: active });
  const guests = useQuery({ ...orpc.parties.list.queryOptions({ input: { eventId: invitationId } }), enabled: active });
  const [size, setSize] = useState<SizeId>("a5");
  const [landscape, setLandscape] = useState(false);
  const [marks, setMarks] = useState(false);
  const [perPageChoice, setPerPageChoice] = useState<PerPage>(1);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set(guestId ? [guestId] : []));
  const [blanks, setBlanks] = useState(guestId ? 0 : 1);
  const [pick, setPick] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [shownSheet, setShownSheet] = useState(0);
  /** Cards drawn so far for the PDF, or null when none is being made. */
  const [progress, setProgress] = useState<number | null>(null);
  const [printing, setPrinting] = useState(false);
  const printCancel = useRef<AbortController | null>(null);
  const pdfCancel = useRef<AbortController | null>(null);

  // Opening for one guest prints just them; opening generally starts with one blank card.
  useEffect(() => {
    if (!active) return;
    setChosen(new Set(guestId ? [guestId] : []));
    setBlanks(guestId ? 0 : 1);
    setPick(null);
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
  const people = guests.data ?? [];
  const perPage = perPageOptions(size, landscape).includes(perPageChoice) ? perPageChoice : 1;
  const layout = useMemo(() => layoutFor({ size, landscape, marks, perPage }), [size, landscape, marks, perPage]);

  const matching = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? people.filter((p) => p.displayName.toLowerCase().includes(needle)) : people;
  }, [people, query]);
  const { rows, top, pager } = usePages(matching, GUEST_ROWS, query);

  // The cards to print, in guest-list order, then the blank cards.
  const items = useMemo<(GuestPartyView | null)[]>(() => {
    const picked = people
      .filter((p) => chosen.has(p.id))
      .map((p) => ({ displayName: p.displayName, ageGroup: p.ageGroup, seats: p.seats, seatLabel: p.seatLabel, rules: p.rules, locale: p.locale }));
    return [...picked, ...Array.from({ length: blanks }, () => null)];
  }, [people, chosen, blanks]);

  const pages = paginate(items.length, perPage);
  const current = Math.min(shownSheet, Math.max(pages.length - 1, 0));
  const pagesPlaced: PlacedCard[][] = pages.map((page) => placements(layout, page).map(({ index, x, y }) => ({ party: items[index], x, y })));
  const onPage = pages.length ? pages[current] : [];
  const whose = onPage.map((i) => items[i]?.displayName ?? "Blank card").join(", ");
  const range = onPage.length > 1 ? `${onPage[0] + 1} to ${onPage[onPage.length - 1] + 1}` : `${onPage[0] + 1}`;
  const canPrint = Boolean(card) && items.length > 0;

  function toggle(id: string, on: boolean) {
    setPick(null);
    setChosen((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function choosePick(value: string) {
    const group = PICKS.find((p) => p.value === value);
    if (!group) return;
    setPick(value);
    setChosen(new Set(people.filter((p) => group.match(guestStatus(p))).map((p) => p.id)));
  }

  async function download() {
    if (!card) return;
    const controller = new AbortController();
    pdfCancel.current = controller;
    setProgress(0);
    try {
      const job: PrintPayload = { size, landscape, marks, perPage, card, parties: items };
      const pdf = await makePrintPdf(job, setProgress, controller.signal);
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
      setProgress(null);
    }
  }

  async function printHere() {
    if (!card) return;
    const controller = new AbortController();
    printCancel.current = controller;
    setPrinting(true);
    try {
      await printJob({ size, landscape, marks, perPage, card, parties: items }, controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error("Could not print", { description: error instanceof Error ? error.message : "Try Download instead." });
      }
    } finally {
      setPrinting(false);
    }
  }

  return (
    <>
      {invitation.isError ? (
        <EmptyState title="We can't open that invitation" description="It may have been deleted." action={<Button variant="secondary" onClick={() => void invitation.refetch()}>Retry</Button>} />
      ) : !card ? (
        <PrintSkeleton />
      ) : (
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
          <div className="grid min-w-0 gap-3 xl:sticky xl:top-24 xl:self-start">
            {pages.length ? (
              <>
                <SheetPreview
                  card={card}
                  layout={layout}
                  pages={pagesPlaced}
                  page={current}
                  onPage={setShownSheet}
                  className="h-[min(66svh,44rem)] xl:h-[min(78svh,56rem)]"
                />
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-label text-text-muted">
                  <Button variant="secondary" size="icon" aria-label="Previous sheet" disabled={current === 0} onClick={() => setShownSheet(current - 1)} icon={<ChevronLeft className="size-5" aria-hidden />} />
                  <p aria-live="polite" className="tabular-nums">
                    {range} of {items.length}, {whose}
                  </p>
                  <Button variant="secondary" size="icon" aria-label="Next sheet" disabled={current >= pages.length - 1} onClick={() => setShownSheet(current + 1)} icon={<ChevronRight className="size-5" aria-hidden />} />
                </div>
              </>
            ) : (
              <p className="grid min-h-60 place-items-center text-center text-label text-text-muted">Choose a guest or add a blank card to see it here.</p>
            )}
          </div>

          <div className="grid min-w-0 gap-6">
            {people.length > 0 ? (
              <section aria-labelledby="print-who" className="grid gap-3">
                <h2 id="print-who" className="font-ceremony text-title leading-tight">
                  Who gets a card
                </h2>
                <FilterChips aria-label="Quick pick" value={pick ?? ""} onValueChange={choosePick} options={PICKS.map(({ value, label }) => ({ value, label }))} />
                <SearchField label="Find a guest" hideLabel value={query} onValueChange={setQuery} placeholder="Find a name" />
                <div ref={top} className="grid gap-1">
                  {rows.map((p) => (
                    <Checkbox key={p.id} checked={chosen.has(p.id)} onCheckedChange={(on) => toggle(p.id, on)} label={`${p.displayName}, ${STATUS[guestStatus(p)].label.toLowerCase()}`} />
                  ))}
                </div>
                <Pager {...pager} noun="guests" />
              </section>
            ) : guests.isError ? (
              <p className="text-label text-text-muted">We couldn't load your guests. You can still print blank cards.</p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <span>
                <span className="block font-semibold">Blank cards</span>
                <span className="block text-label text-text-muted">To fill in by hand.</span>
              </span>
              <NumberField label="Blank cards" value={blanks} min={0} max={100} onValueChange={setBlanks} />
            </div>

            <Field label="Paper">
              <SegmentedControl aria-label="Paper size" value={size} onValueChange={(v) => setSize(v as SizeId)} options={SIZE_OPTIONS} />
            </Field>
            <Field label="Direction">
              <SegmentedControl aria-label="Direction" value={landscape ? "landscape" : "portrait"} onValueChange={(v) => setLandscape(v === "landscape")} options={DIRECTION_OPTIONS} />
            </Field>
            <Field label="Cards per sheet">
              <SegmentedControl
                aria-label="Cards per sheet"
                value={String(perPage)}
                onValueChange={(v) => setPerPageChoice(Number(v) as PerPage)}
                options={perPageOptions(size, landscape).map((n) => ({ value: String(n), label: String(n) }))}
              />
            </Field>

            <Collapsible label="For a print shop">
              <Switch checked={marks} onCheckedChange={setMarks} label="Bleed and crop marks" />
            </Collapsible>
            <Collapsible label="Printing tips">
              <ol className="grid list-decimal gap-1.5 pl-5 text-label text-text-muted">
                <li>Scale 100%. Do not fit to page.</li>
                <li>No margins. Colours print as drawn.</li>
              </ol>
            </Collapsible>

            <div className="grid gap-3">
              {progress === null ? (
                <Button disabled={!canPrint} onClick={() => void download()} icon={<Download className="size-5" aria-hidden />}>
                  Download {cards(items.length)}
                </Button>
              ) : (
                <div className="flex items-center gap-3">
                  <Button loading className="flex-1">
                    Making {progress} of {items.length}
                  </Button>
                  <Button variant="secondary" onClick={() => pdfCancel.current?.abort()}>
                    Cancel
                  </Button>
                </div>
              )}
              <Button variant="secondary" disabled={!canPrint || printing} loading={printing} onClick={() => void printHere()} icon={<Printer className="size-5" aria-hidden />}>
                Print {cards(items.length)}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
