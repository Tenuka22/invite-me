import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, RotateCw, UserPlus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { guestLink, useGuestShare } from "@/components/guest-share";
import { GuestRow, GuestTableRow } from "@/components/guest-row";
import { guestStatus, STATUS, STATUS_ORDER, type GuestStatus } from "@/components/guest-status";
import { POLL_MS } from "@/components/host-meter";
import { PeopleGroup } from "@/components/person-avatar";
import { PrintDialog } from "@/components/print-dialog";
import { toast } from "@invite-me/ui/components/toast";
import {
  AlertDialog,
  AlertDialogContent,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  EmptyState,
  FilterChips,
  SearchField,
  Skeleton,
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";

type Filter = "all" | GuestStatus;

/** A spreadsheet cell: quoted, and defanged if it could be read as a formula. */
function csvCell(value: string | number) {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Saves the guests on screen as a CSV file. The BOM keeps Sinhala names readable in Excel. */
function downloadGuestCsv(rows: PartyView[]) {
  const head = ["Guest", "Seats", "Answer", "Coming", "Table or note", "Opens", "Private link"];
  const body = rows.map((p) => [p.displayName, p.seats, STATUS[guestStatus(p)].label, p.rsvp === "yes" ? p.confirmedSeats : 0, p.seatLabel ?? "", p.opens, p.revoked ? "" : guestLink(p)]);
  const csv = [head, ...body].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "guests.csv";
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Saved ${rows.length} ${rows.length === 1 ? "guest" : "guests"}`, { description: "Open guests.csv in Excel or Google Sheets." });
}

export function GuestList({ eventId, onAddFirst }: { eventId: string; onAddFirst: () => void }) {
  const queryClient = useQueryClient();
  const parties = useQuery({
    ...orpc.parties.list.queryOptions({ input: { eventId } }),
    refetchInterval: POLL_MS,
  });
  const share = useGuestShare(eventId);
  const revoke = useMutation(
    orpc.parties.revoke.mutationOptions({
      onSuccess: async () => {
        toast.success("Link turned off", { description: "That family can no longer open the invitation." });
        setRevoking(null);
        await queryClient.invalidateQueries({ queryKey: orpc.parties.list.queryKey({ input: { eventId } }) });
      },
      onError: (error) => toast.error("Couldn't turn off the link", { description: error.message }),
    }),
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [revoking, setRevoking] = useState<PartyView | null>(null);
  const [linkOf, setLinkOf] = useState<PartyView | null>(null);
  const [printing, setPrinting] = useState<PartyView | null>(null);
  const root = useRef<HTMLDivElement>(null);

  // "/" jumps to the search box, as in most list apps. It never fires while typing in a field.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const input = root.current?.querySelector<HTMLInputElement>('input[type="search"]');
      if (!input) return;
      event.preventDefault();
      input.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = useMemo(() => {
    const c: Partial<Record<GuestStatus, number>> = {};
    for (const p of parties.data ?? []) {
      const s = guestStatus(p);
      c[s] = (c[s] ?? 0) + 1;
    }
    return c;
  }, [parties.data]);

  if (parties.isError && !parties.data) {
    return (
      <EmptyState
        title="Couldn't load your guests"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" icon={<RotateCw className="size-5" aria-hidden />} onClick={() => parties.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }
  if (!parties.data) {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    );
  }
  if (parties.data.length === 0) {
    return (
      <EmptyState
        art={<PeopleGroup names={["Silva family", "Perera family", "Aunty Nimala", "Kasun & Dilini"]} size={48} />}
        title="No guests yet"
        description="Add the first family and we'll make their private link, ready for WhatsApp."
        action={
          <Button icon={<UserPlus className="size-5" aria-hidden />} onClick={onAddFirst}>
            Add guest
          </Button>
        }
      />
    );
  }

  const actions = { copy: share.copy, share: share.share, whatsapp: share.openWhatsapp, showLink: setLinkOf, print: setPrinting, revoke: setRevoking };
  const needle = query.trim().toLowerCase();
  const visible = [...parties.data]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((p) => (filter === "all" || guestStatus(p) === filter) && (!needle || p.displayName.toLowerCase().includes(needle) || (p.seatLabel ?? "").toLowerCase().includes(needle)));

  const chips = [
    { value: "all", label: "All", count: parties.data.length },
    ...[...STATUS_ORDER, "revoked" as const].filter((s) => counts[s]).map((s) => ({ value: s, label: STATUS[s].label, count: counts[s] })),
  ];

  return (
    <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-end">
        <SearchField label="Find a guest (press /)" value={query} onValueChange={setQuery} placeholder="Name, family or table" count={needle ? visible.length : undefined} countText={(n) => `${n} ${n === 1 ? "guest matches" : "guests match"}`} />
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <FilterChips aria-label="Show guests" value={filter} onValueChange={(v) => setFilter(v as Filter)} options={chips} />
          <Button variant="secondary" size="compact" icon={<Download className="size-4" strokeWidth={1.75} aria-hidden />} onClick={() => downloadGuestCsv(visible)} disabled={visible.length === 0}>
            Export CSV
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No guests match"
          description="Try a different name or choose another status."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear search
            </Button>
          }
        />
      ) : (
        <>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:hidden">
            {visible.map((party) => (
              <GuestRow key={party.id} party={party} actions={actions} />
            ))}
          </ul>
          <div className="hidden overflow-hidden rounded-lg border border-border bg-surface-raised lg:block">
            <Table density="compact">
              <TableHeader>
                <TableRow>
                  <TableHead>Guest</TableHead>
                  <TableHead>Answer</TableHead>
                  <TableHead numeric>Seats</TableHead>
                  <TableHead numeric>Coming</TableHead>
                  <TableHead>Last activity</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((party) => (
                  <GuestTableRow key={party.id} party={party} actions={actions} />
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <AlertDialog open={revoking !== null} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent
          title={`Turn off ${revoking?.displayName ?? "this guest"}'s link?`}
          description="They won't be able to open the invitation any more. This can't be undone."
          confirmLabel="Turn off link"
          loading={revoke.isPending}
          onConfirm={() => revoking && revoke.mutate({ id: revoking.id })}
        />
      </AlertDialog>

      <Dialog open={linkOf !== null} onOpenChange={(open) => !open && setLinkOf(null)}>
        <DialogContent
          title="Guest link"
          description={linkOf ? `Private link for ${linkOf.displayName}.` : undefined}
          size="sm"
          footer={
            <>
              <DialogClose render={<Button variant="secondary" />}>Close</DialogClose>
              <Button icon={<Copy className="size-5" aria-hidden />} onClick={() => linkOf && share.copy(linkOf)}>
                Copy link
              </Button>
            </>
          }
        >
          <p className="break-all rounded-md bg-sunken px-4 py-3 text-label text-text-muted">{linkOf ? guestLink(linkOf) : ""}</p>
        </DialogContent>
      </Dialog>

      <PrintDialog
        invitationId={eventId}
        guestId={printing?.id}
        open={printing !== null}
        onOpenChange={(open) => !open && setPrinting(null)}
      />
    </div>
  );
}
