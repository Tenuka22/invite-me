import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Printer, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { FlowBar } from "@/components/host-shell";
import { type GuestStatus, guestStatus, STATUS } from "@/components/guest-status";
import { invitationTitle } from "@/components/invitation-card";
import { SheetPreview, encodePrintJob, printedPages } from "@/components/print-sheet";
import { PrintSkeleton } from "@/components/skeletons";
import { type Covers, PX_PER_MM, SIZES, type PerPage, type PrintPayload, type SizeId, layoutFor, paginate, perPageOptions, summaryOf, trimOf } from "@/lib/print-layout";
import { makePrintPdf } from "@/lib/print-pdf";
import type { GuestPartyView } from "@/presets/types";
import { orpc } from "@/utils/orpc";
import { cn } from "@invite-me/ui/lib/utils";
import { toast } from "@invite-me/ui/components/toast";
import {
  Button,
  Checkbox,
  Collapsible,
  Dialog,
  DialogContent,
  EmptyState,
  Field,
  FilterChips,
  NumberField,
  Pager,
  SearchField,
  SegmentedControl,
  Switch,
  usePages,
} from "@invite-me/ui/components";

const SIZE_IDS = Object.keys(SIZES) as SizeId[];
const COVER_OPTIONS: { value: Covers; label: string }[] = [
  { value: "none", label: "Cards" },
  { value: "too", label: "Both" },
  { value: "only", label: "Covers" },
];
const COVER_LINES: Record<Covers, string> = {
  none: "The invitation, one for each guest.",
  too: "The invitation, and a cover with the guest's name.",
  only: "Only the covers, with each guest's name.",
};
const DIRECTION_OPTIONS = [
  { value: "portrait", label: "Portrait", icon: <RectangleVertical className="size-5" aria-hidden /> },
  { value: "landscape", label: "Landscape", icon: <RectangleHorizontal className="size-5" aria-hidden /> },
];
const GUEST_ROWS = 25;
/** A list this short is open from the start, so the choices after it stay on the first screen. */
const OPEN_LIST = 3;
/** A longer list than this can be searched. */
const SEARCH_LIST = 8;

/** Quick picks: each one ticks exactly the guests in its group. "All" leaves out the guests whose link is off. */
const PICKS: { value: string; label: string; match: (status: GuestStatus) => boolean }[] = [
  { value: "all", label: "All", match: (s) => s !== "revoked" },
  { value: "coming", label: "Coming", match: (s) => s === "confirmed" },
  { value: "no-reply", label: "No reply", match: (s) => s === "awaiting" || s === "not-opened" },
  { value: "not-sent", label: "Not sent", match: (s) => s === "not-shared" },
  { value: "in-person", label: "Invited in person", match: (s) => s === "in-person" },
];

/** A quick pick, which follows the guest list as it changes, or guests ticked one by one. */
type Choice = { pick: string } | { ids: ReadonlySet<string> };
const EVERYONE: Choice = { pick: "all" };

/** "Nimal, Kamala, Ruwan and 9 more". */
function someNames(people: readonly { displayName: string }[]) {
  const names = people.slice(0, 3).map((p) => p.displayName);
  return people.length > 3 ? `${names.join(", ")} and ${people.length - 3} more` : names.join(", ");
}

const FILE_SUFFIX: Record<Covers, string> = { none: "cards", too: "cards and covers", only: "covers" };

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

/** The print workspace in a dialog, opened for one guest. */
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
        <PrintStudio invitationId={invitationId} guestId={guestId} active={open} inDialog />
      </DialogContent>
    </Dialog>
  );
}

/**
 * The print workspace. The paper stays in view while the choices beside it (under it on a phone) go in one order:
 * who, what to print, paper. The count and the two ways to print are docked at the bottom, always in reach.
 */
export function PrintStudio({ invitationId, guestId, active = true, inDialog = false }: { invitationId: string; guestId?: string; active?: boolean; inDialog?: boolean }) {
  const invitation = useQuery({ ...orpc.invitations.get.queryOptions({ input: { id: invitationId } }), enabled: active });
  const guests = useQuery({ ...orpc.parties.list.queryOptions({ input: { eventId: invitationId } }), enabled: active });
  const [size, setSize] = useState<SizeId>("a5");
  const [landscape, setLandscape] = useState(false);
  const [marks, setMarks] = useState(false);
  const [perPageChoice, setPerPageChoice] = useState<PerPage>(1);
  const [covers, setCovers] = useState<Covers>("none");
  const [choice, setChoice] = useState<Choice>(() => (guestId ? { ids: new Set([guestId]) } : EVERYONE));
  /** Null until the host sets it: then it is one blank card when there are no guests, and none when there are. */
  const [blanksChoice, setBlanksChoice] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [onlyChosen, setOnlyChosen] = useState(false);
  const [shownSpread, setShownSpread] = useState(0);
  /** Pictures drawn so far for the PDF, or null when none is being made. */
  const [progress, setProgress] = useState<number | null>(null);
  const [printing, setPrinting] = useState(false);
  const printCancel = useRef<AbortController | null>(null);
  const pdfCancel = useRef<AbortController | null>(null);

  // Opening for one guest prints just them; opening generally prints everyone.
  useEffect(() => {
    if (!active) return;
    setChoice(guestId ? { ids: new Set([guestId]) } : EVERYONE);
    setBlanksChoice(null);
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
  const blanks = blanksChoice ?? (people.length ? 0 : 1);

  const pick = "pick" in choice ? choice.pick : "";
  const chosen = useMemo(() => {
    if ("ids" in choice) return choice.ids;
    const group = PICKS.find((p) => p.value === choice.pick)!;
    return new Set(people.filter((p) => group.match(guestStatus(p))).map((p) => p.id));
  }, [people, choice]);
  const picks = PICKS.map(({ value, label, match }) => ({ value, label, count: people.filter((p) => match(guestStatus(p))).length })).filter((p) => p.count > 0 || p.value === "all" || p.value === pick);

  const listed = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return people.filter((p) => (!onlyChosen || chosen.has(p.id)) && p.displayName.toLowerCase().includes(needle));
  }, [people, query, onlyChosen, chosen]);
  const { rows, top, pager } = usePages(listed, GUEST_ROWS, `${query} ${onlyChosen}`);
  const picked = people.filter((p) => chosen.has(p.id));
  // Ticked guests that a page or a search keeps out of sight are named under the list.
  const unseen = picked.filter((p) => !rows.includes(p));

  // The cards to print, in guest-list order, then the blank cards.
  const items = useMemo<(GuestPartyView | null)[]>(
    () => [
      ...people
        .filter((p) => chosen.has(p.id))
        .map((p) => ({ displayName: p.displayName, ageGroup: p.ageGroup, seats: p.seats, seatLabel: p.seatLabel, rules: p.rules, locale: p.locale })),
      ...Array.from({ length: blanks }, () => null),
    ],
    [people, chosen, blanks],
  );

  const groups = paginate(items.length, perPage);
  const spreads = useMemo(() => {
    const pages = printedPages(layout, { parties: items, perPage, covers });
    const each = covers === "too" ? 2 : 1;
    return Array.from({ length: pages.length / each }, (_, i) => pages.slice(i * each, (i + 1) * each));
  }, [layout, items, perPage, covers]);
  const current = Math.min(shownSpread, Math.max(spreads.length - 1, 0));
  const onSheet = groups[current] ?? [];
  const whose = onSheet.map((i) => items[i]?.displayName ?? "Blank").join(", ");
  const range = onSheet.length > 1 ? `${onSheet[0] + 1} to ${onSheet[onSheet.length - 1] + 1}` : `${onSheet[0] + 1}`;
  const summary = summaryOf(items.length, { size, perPage, covers });
  const pictures = items.length * (covers === "too" ? 2 : 1);
  const canPrint = Boolean(card) && items.length > 0;

  function toggle(id: string, on: boolean) {
    const next = new Set(chosen);
    if (on) next.add(id);
    else next.delete(id);
    setChoice({ ids: next });
  }

  async function download() {
    if (!card) return;
    const controller = new AbortController();
    pdfCancel.current = controller;
    setProgress(0);
    try {
      const pdf = await makePrintPdf({ size, landscape, marks, perPage, covers, card, parties: items }, setProgress, controller.signal);
      const url = URL.createObjectURL(pdf);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${invitationTitle(card).replace(/&/g, "and").replace(/[\\/:*?"<>|]+/g, "")} ${FILE_SUFFIX[covers]} ${size}.pdf`.replace(/\s+/g, "-");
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
      await printJob({ size, landscape, marks, perPage, covers, card, parties: items }, controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error("Could not print", { description: error instanceof Error ? error.message : "Try Download instead." });
      }
    } finally {
      setPrinting(false);
    }
  }

  if (invitation.isError) {
    return <EmptyState title="We can't open that invitation" description="It may have been deleted." action={<Button variant="secondary" onClick={() => void invitation.refetch()}>Retry</Button>} />;
  }
  if (!card || guests.isPending) return <PrintSkeleton inDialog={inDialog} />;

  const actions = (
    <>
      <p aria-live="polite" className="min-w-0 text-label tabular-nums">
        {progress !== null ? (
          <span className="font-semibold">
            Drawing {progress} of {pictures}
          </span>
        ) : items.length ? (
          <>
            <span className="block font-semibold">{summary.what}</span>
            <span className="block text-text-muted">{summary.pages}</span>
          </>
        ) : (
          <span className="text-text-muted">Nobody chosen yet</span>
        )}
      </p>
      <div className="flex shrink-0 gap-2 sm:gap-3">
        {progress === null ? (
          <Button variant="secondary" disabled={!canPrint} loading={printing} onClick={() => void printHere()} icon={<Printer className="size-5" aria-hidden />} className="max-sm:px-3">
            <span className="max-sm:sr-only">Print</span>
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => pdfCancel.current?.abort()}>
            Cancel
          </Button>
        )}
        <Button disabled={!canPrint} loading={progress !== null} onClick={() => void download()} icon={<Download className="size-5" aria-hidden />}>
          <span>
            Download<span className="max-sm:sr-only"> PDF</span>
          </span>
        </Button>
      </div>
    </>
  );

  return (
    <div className="@container">
      {/* A flex column, not a grid: in a grid the preview could only stick within its own row. */}
      <div className="flex flex-col gap-6 @xl:grid @xl:grid-cols-[minmax(0,1fr)_17rem] @xl:items-start @xl:gap-8 @3xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className={cn("z-1 grid min-w-0 gap-2 rounded-lg bg-sunken p-3 @xl:p-5 [@media(min-height:36rem)]:sticky", inDialog ? "top-0" : "top-14 md:top-24")}>
          {spreads.length ? (
            <>
              <SheetPreview card={card} layout={layout} spreads={spreads} spread={current} onSpread={setShownSpread} className={cn("h-[30svh] min-h-44", inDialog ? "@xl:h-[min(50svh,28rem)]" : "@xl:h-[calc(100svh-25rem)] @xl:min-h-80")} />
              <div className="flex min-h-11 items-center justify-center gap-3 text-label text-text-muted">
                {spreads.length > 1 ? <Button variant="secondary" size="icon" aria-label="Previous sheet" disabled={current === 0} onClick={() => setShownSpread(current - 1)} icon={<ChevronLeft className="size-5" aria-hidden />} /> : null}
                <p aria-live="polite" className="line-clamp-2 min-w-0 text-center tabular-nums">
                  {range} of {items.length}, {whose}
                </p>
                {spreads.length > 1 ? <Button variant="secondary" size="icon" aria-label="Next sheet" disabled={current >= spreads.length - 1} onClick={() => setShownSpread(current + 1)} icon={<ChevronRight className="size-5" aria-hidden />} /> : null}
              </div>
            </>
          ) : (
            <p className="grid h-[30svh] min-h-44 place-items-center text-center text-label text-text-muted">Choose a guest or add a blank card to see it here.</p>
          )}
        </div>

        <div className="grid min-w-0 gap-6 [&>section+section]:border-t [&>section+section]:border-border [&>section+section]:pt-6">
          <section aria-labelledby="print-what" className="grid gap-3">
            <h2 id="print-what" className="font-ceremony text-title leading-tight">
              What to print
            </h2>
            <SegmentedControl aria-label="What to print" value={covers} onValueChange={(v) => setCovers(v as Covers)} options={COVER_OPTIONS} />
            <p className="text-label text-text-muted">{COVER_LINES[covers]}</p>
            {covers === "none" ? null : <CoverHelp covers={covers} perPage={perPage} wide={layout.pageW > layout.pageH} />}
          </section>

          <section aria-labelledby="print-who" className="grid gap-3">
            <h2 id="print-who" className="font-ceremony text-title leading-tight">
              Who gets one
            </h2>
            {people.length > 0 ? (
              <>
                {/* One guest is a tick on or off; groups to pick from only help with more. */}
                {people.length > 1 ? <FilterChips aria-label="Quick pick" density="compact" value={pick} onValueChange={(value) => setChoice({ pick: value })} options={picks} /> : null}
                <Collapsible label={`${picked.length} of ${people.length} ${people.length === 1 ? "guest" : "guests"} chosen`} defaultOpen={people.length <= OPEN_LIST}>
                  {people.length > SEARCH_LIST ? <SearchField label="Find a guest" hideLabel value={query} onValueChange={setQuery} placeholder="Find a name" /> : null}
                  {people.length > GUEST_ROWS ? <Checkbox checked={onlyChosen} onCheckedChange={setOnlyChosen} label="Show only chosen guests" className="border-b border-border" /> : null}
                  <div ref={top} className="grid scroll-mt-24 divide-y divide-border rounded-md border border-border">
                    {rows.map((p) => (
                      <div key={p.id} className="flex items-center gap-3 px-3">
                        <Checkbox checked={chosen.has(p.id)} onCheckedChange={(on) => toggle(p.id, on)} label={p.displayName} className="min-h-12 min-w-0 flex-1 break-words" />
                        <span className="shrink-0 text-label text-text-muted">{STATUS[guestStatus(p)].label}</span>
                      </div>
                    ))}
                    {rows.length === 0 ? <p className="p-3 text-label text-text-muted">{query.trim() ? `No guest called “${query.trim()}” here.` : "Nobody chosen yet."}</p> : null}
                  </div>
                  <Pager {...pager} noun="guests" />
                  {unseen.length > 0 ? (
                    <p className="rounded-md bg-sunken px-3 py-2 text-label">
                      Also chosen, not in the rows above: {someNames(unseen)}
                    </p>
                  ) : null}
                </Collapsible>
              </>
            ) : guests.isError ? (
              <p className="text-label text-text-muted">We couldn't load your guests. You can still print blank cards.</p>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <span>
                <span className="block font-semibold">Blank cards</span>
                <span className="block text-label text-text-muted">To fill in by hand.</span>
              </span>
              <NumberField label="Blank cards" value={blanks} min={0} max={100} onValueChange={setBlanksChoice} />
            </div>
          </section>

          <section aria-labelledby="print-paper" className="grid gap-4">
            <h2 id="print-paper" className="font-ceremony text-title leading-tight">
              Paper
            </h2>
            <SizePicker size={size} landscape={landscape} onSize={setSize} />
            <Field label="Direction">
              <SegmentedControl aria-label="Direction" value={landscape ? "landscape" : "portrait"} onValueChange={(v) => setLandscape(v === "landscape")} options={DIRECTION_OPTIONS} />
            </Field>
            {perPageOptions(size, landscape).length > 1 ? (
              <Field label="Cards per sheet" description={perPage > 1 ? "Prints on A4. Cut along the dashed lines." : undefined}>
                <SegmentedControl
                  aria-label="Cards per sheet"
                  value={String(perPage)}
                  onValueChange={(v) => setPerPageChoice(Number(v) as PerPage)}
                  options={perPageOptions(size, landscape).map((n) => ({ value: String(n), label: String(n) }))}
                />
              </Field>
            ) : null}
            <div>
              {perPage === 1 ? (
                <Collapsible label="For a print shop">
                  <Switch checked={marks} onCheckedChange={setMarks} label="Bleed and crop marks" />
                </Collapsible>
              ) : null}
              <Collapsible label="Printing tips">
                <ul className="grid list-disc gap-1.5 pl-5 text-label text-text-muted">
                  <li>Scale 100%. Do not fit to page.</li>
                  <li>No margins. Colours print as drawn.</li>
                </ul>
              </Collapsible>
            </div>
          </section>
        </div>

        {/* The dialog keeps a little padding under its last line; the bar covers it, so nothing scrolls by below. */}
        {inDialog ? <div className="sticky bottom-0 z-1 col-span-full flex items-center justify-between gap-3 border-t border-border bg-surface-raised pb-2 pt-3 after:absolute after:inset-x-0 after:top-full after:h-8 after:bg-surface-raised md:after:h-6">{actions}</div> : null}
      </div>
      {inDialog ? null : <FlowBar>{actions}</FlowBar>}
    </div>
  );
}

/** The paper sizes, drawn beside each other at one scale, so A6 looks as small as it is. */
function SizePicker({ size, landscape, onSize }: { size: SizeId; landscape: boolean; onSize: (size: SizeId) => void }) {
  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-2 text-label font-medium">Card size</legend>
      <div className="grid grid-cols-3 gap-2">
        {SIZE_IDS.map((id) => {
          const { w, h } = trimOf(id, landscape);
          return (
            <label key={id} className="grid cursor-pointer justify-items-center gap-2 rounded-md border border-border px-1 py-3 text-center transition-colors hover:bg-sunken has-checked:border-betel has-checked:bg-young has-checked:text-betel has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus-ring">
              <input type="radio" name="print-size" value={id} checked={id === size} onChange={() => onSize(id)} className="sr-only" />
              <span aria-hidden className="grid h-15 place-items-end">
                <span className="block rounded-[2px] border border-current bg-white" style={{ width: w / 5, height: h / 5 }} />
              </span>
              <span>
                <span className="block font-semibold">{id.toUpperCase()}</span>
                <span className="block text-caption tabular-nums">
                  {w} × {h} mm
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** How the printed covers and cards go together. `wide` is whether the sheet itself lies on its side. */
function CoverHelp({ covers, perPage, wide }: { covers: Covers; perPage: PerPage; wide: boolean }) {
  return (
    <div className="grid gap-2 rounded-md bg-sunken px-4 py-3 text-label">
      {covers === "only" ? (
        <p>Lay each cover on top of the card with the same name.</p>
      ) : (
        <>
          <p>
            <b className="font-semibold">Printing on both sides:</b> choose “flip on {wide ? "short" : "long"} edge”. The cover comes out on the front and that guest's card on the back.
            {perPage > 1 ? " Covers run right to left on the sheet so each one lands behind its own card." : ""}
          </p>
          <p>
            <b className="font-semibold">Printing on one side:</b> each {perPage > 1 ? "sheet of covers" : "cover"} comes just before its {perPage > 1 ? "cards" : "card"}. {perPage > 1 ? "Cut them out, then lay" : "Lay"} each cover on the card with the same name.
          </p>
        </>
      )}
    </div>
  );
}
