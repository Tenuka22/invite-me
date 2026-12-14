import { useQuery } from "@tanstack/react-query";
import { Download, Printer, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { PrintStyle, SIZES, Sheet, SheetPreview, layoutFor, type PrintPayload, type SizeId } from "@/components/print-sheet";
import { toast } from "@invite-me/ui/components/toast";
import { Button, Dialog, DialogContent, EmptyState, Field, SegmentedControl, Select, Skeleton, Switch } from "@invite-me/ui/components";
import { ENV } from "@/env.public";
import type { GuestPartyView } from "@/presets/types";
import { orpc } from "@/utils/orpc";

const SIZE_OPTIONS = (Object.keys(SIZES) as SizeId[]).map((s) => ({ value: s, label: s.toUpperCase() }));
const DIRECTION_OPTIONS = [
  { value: "portrait", label: "Portrait", icon: <RectangleVertical className="size-5" aria-hidden /> },
  { value: "landscape", label: "Landscape", icon: <RectangleHorizontal className="size-5" aria-hidden /> },
];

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
  const [busy, setBusy] = useState(false);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (active) setWho(guestId ?? "blank");
  }, [active, guestId]);

  const card = invitation.data?.card;
  const people = guests.data;
  const sheets = useMemo<(GuestPartyView | null)[]>(() => {
    const list = people ?? [];
    const chosen = who === "all" ? list : list.filter((p) => p.id === who);
    if (who === "blank" || chosen.length === 0) return [null];
    return chosen.map((p) => ({ displayName: p.displayName, ageGroup: p.ageGroup, seats: p.seats, seatLabel: p.seatLabel, rules: p.rules }));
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
    setBusy(true);
    try {
      const res = await fetch(`${ENV.VITE_SERVER_URL.replace(/\/$/, "")}/api/print-pdf`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ size, landscape, marks, card, parties: sheets } satisfies PrintPayload),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? `The server answered ${res.status}`);
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${card.name1}-${card.name2}-${size}.pdf`.replace(/\s+/g, "-");
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Your PDF is ready");
    } catch (error) {
      toast.error("Could not make the PDF", { description: error instanceof Error ? error.message : "Try Print instead." });
    } finally {
      setBusy(false);
    }
  }

  // Browser printing: mount the real-size sheets, let the artwork draw, print, then remove them.
  function printHere() {
    setPrinting(true);
    window.setTimeout(() => window.print(), 1800);
  }
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    return () => window.removeEventListener("afterprint", done);
  }, [printing]);

  const ready = Boolean(card);

  return (
    <>
      {invitation.isError ? (
        <EmptyState title="We can't open that invitation" description="It may have been deleted." action={<Button variant="secondary" onClick={() => void invitation.refetch()}>Retry</Button>} />
      ) : !card ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <Skeleton className="aspect-[3/4] w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10">
          <div className="grid min-w-0 gap-3">
            <div className="grid min-w-0 place-items-center rounded-lg border border-border bg-surface-raised p-4 md:p-6">
              <SheetPreview card={card} party={sheets[0] ?? null} {...layout} marks={marks} />
            </div>
            <p className="text-center text-label text-text-muted">
              {SIZES[size].label} · {landscape ? "Landscape" : "Portrait"} · {SIZES[size].w} × {SIZES[size].h} mm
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

            <section aria-labelledby="print-how" className="grid gap-2 rounded-lg border border-border bg-surface-raised p-4">
              <h2 id="print-how" className="text-label font-medium">
                Printing at home
              </h2>
              <ol className="grid list-decimal gap-1.5 pl-5 text-label text-text-muted">
                <li>Paper: {SIZES[size].label}, {landscape ? "landscape" : "portrait"}.</li>
                <li>Scale: 100%. Do not fit to page.</li>
                <li>Margins: none. Turn on background graphics.</li>
              </ol>
            </section>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <Button variant="secondary" disabled={!ready || printing} loading={printing} onClick={printHere} icon={<Printer className="size-5" aria-hidden />}>
                Print
              </Button>
              <Button loading={busy} disabled={!ready} onClick={() => void download()} icon={<Download className="size-5" aria-hidden />}>
                Download PDF
              </Button>
            </div>
          </div>
        </div>
      )}
      {printing && card
        ? createPortal(
            <div data-print-root className="hidden print:block">
              <PrintStyle pageW={layout.pageW} pageH={layout.pageH} />
              <style>{`@media print { body > *:not([data-print-root]) { display: none !important; } }`}</style>
              {sheets.map((party, i) => (
                <Sheet key={party?.displayName ?? `blank-${i}`} card={card} party={party} last={i === sheets.length - 1} {...layout} marks={marks} fit={1} />
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
