import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, RotateCw, Send, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Sheaf } from "@/components/betel";
import { EditGuestDialog } from "@/components/add-guest-dialog";
import { GuestLinkDialog } from "@/components/guest-link-dialog";
import { guestLink, useGuestShare } from "@/components/guest-share";
import { ReplyCount } from "@/components/family-list";
import { GuestRow } from "@/components/guest-row";
import { guestStatus, STATUS, STATUS_ORDER, type GuestStatus } from "@/components/guest-status";
import { PrintDialog } from "@/components/print-dialog";
import { QuickAdd } from "@/components/quick-add";
import { ReplyDialog } from "@/components/reply-dialog";
import { SendQueue } from "@/components/send-queue";
import { GuestRowsSkeleton } from "@/components/skeletons";
import { toast } from "@invite-me/ui/components/toast";
import {
  AlertDialog,
  AlertDialogContent,
  Button,
  EmptyState,
  FilterChips,
  SearchField,
} from "@invite-me/ui/components";
import { downloadCsv } from "@/lib/csv";
import { countsChanged, keepGuests, patchGuest } from "@/lib/guest-writes";
import { useVillageGate } from "@/components/village-gate";
import { type Couple, LANGUAGES, RELATION_LABELS, peopleText, useCouple } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";
import { orpc } from "@/utils/orpc";

type Filter = "all" | GuestStatus;

const INVITED_AS: Record<PartyView["invitedAs"], string> = { single: "One person", couple: "Couple", group: "Family or group" };

/** Saves the guests on screen as a CSV file. */
function downloadGuestCsv(rows: PartyView[], couple: Couple | null) {
  const head = ["Guest", "Invited as", "Married", "Seats", "People", "Whose guest", "How you know them", "Invited in person", "Answer", "Answer from", "Coming", "Table", "Note", "Card language", "Opens", "Private link"];
  const body = rows.map((p) => [
    p.displayName,
    INVITED_AS[p.invitedAs],
    p.married ? "Yes" : "",
    p.seats,
    peopleText(p),
    p.side && couple ? couple[p.side - 1]! : "",
    p.relation ? RELATION_LABELS[p.relation] : "",
    p.offline ? "Yes" : "",
    STATUS[guestStatus(p)].label,
    p.rsvp === "pending" ? "" : p.rsvpBy === "host" ? "Recorded for them" : "Their invitation",
    p.rsvp === "yes" ? p.confirmedSeats : 0,
    p.seatLabel ?? "",
    p.rules ?? "",
    LANGUAGES.find((l) => l.value === p.locale)?.label ?? p.locale,
    p.opens,
    p.revoked ? "" : guestLink(p),
  ]);
  downloadCsv("guests.csv", [head, ...body]);
  toast.success(`Saved ${rows.length} ${rows.length === 1 ? "guest" : "guests"}`, { description: "Open guests.csv in Excel or Google Sheets." });
}

export function GuestList({ eventId, onAddFirst, onAddMany }: { eventId: string; onAddFirst: (name: string) => void; onAddMany: () => void }) {
  const queryClient = useQueryClient();
  const parties = useParties(eventId);
  const share = useGuestShare(eventId);
  const couple = useCouple(eventId);
  // Each change shows at once; if the server refuses it, the row goes back and the message offers another try.
  const failed = (title: string, error: Error, again: () => void) => toast.error(title, { description: error.message, action: { label: "Try again", onClick: again } });
  const revoke = useMutation(
    orpc.parties.revoke.mutationOptions({
      onMutate: async ({ id }) => {
        setRevoking(null);
        return { undo: await patchGuest(queryClient, eventId, id, { revoked: true }) };
      },
      onSuccess: async (party) => {
        toast.success("Link turned off", { description: `${party.displayName} can no longer open the invitation.`, action: { label: "Undo", onClick: () => restore.mutate({ id: party.id }) } });
        await keepGuests(queryClient, eventId, [party]);
      },
      onError: (error, input, context) => {
        context?.undo();
        failed("Couldn't turn off the link", error, () => revoke.mutate(input));
      },
    }),
  );
  const village = useVillageGate(eventId);
  const restore = useMutation(
    orpc.parties.restore.mutationOptions({
      onMutate: async ({ id }) => ({ undo: await patchGuest(queryClient, eventId, id, { revoked: false }) }),
      onSuccess: async (party) => {
        toast.success("Link turned back on", { description: `${party.displayName} can use the same link as before.` });
        await keepGuests(queryClient, eventId, [party]);
      },
      onError: (error, input, context) => {
        context?.undo();
        if (!village.stopped(error, () => restore.mutate(input))) failed("Couldn't turn the link back on", error, () => restore.mutate(input));
      },
    }),
  );
  const remove = useMutation(
    orpc.parties.remove.mutationOptions({
      onMutate: async ({ id }) => {
        setRemoving(null);
        return { undo: await patchGuest(queryClient, eventId, id, null) };
      },
      onSuccess: () => {
        toast.success("Guest removed");
        countsChanged(queryClient);
      },
      onError: (error, input, context) => {
        context?.undo();
        failed("Couldn't remove the guest", error, () => remove.mutate(input));
      },
    }),
  );
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id: eventId } }));
  const [sending, setSending] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [revoking, setRevoking] = useState<PartyView | null>(null);
  const [removing, setRemoving] = useState<PartyView | null>(null);
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [editing, setEditing] = useState<PartyView | null>(null);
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
    return <GuestRowsSkeleton />;
  }
  if (parties.data.length === 0) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <section aria-labelledby="no-guests" className="grid justify-items-center gap-3 pt-2 text-center">
          <Sheaf counts={{ coming: 0, maybe: 0, declined: 0, waiting: 14 }} label="An empty sheaf of betel leaves" className="mx-auto w-full max-w-60 text-border-strong" />
          <h2 id="no-guests" className="font-ceremony text-heading">Who will you ask first?</h2>
          <p className="max-w-[40ch] text-text-muted">Every seat is a leaf. It turns green when they say yes.</p>
        </section>
        <QuickAdd eventId={eventId} onSend={(party) => void share.send(party)} onMore={onAddFirst} />
        <Button variant="ghost" className="justify-self-center" icon={<Users className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onAddMany}>
          Paste a whole list
        </Button>
      </div>
    );
  }

  const actions = { copy: share.copy, send: (party: PartyView) => void share.send(party), whatsapp: share.openWhatsapp, showLink: setLinkOf, print: setPrinting, edit: setEditing, revoke: setRevoking, restore: (party: PartyView) => restore.mutate({ id: party.id }), remove: setRemoving, answer: (party: PartyView) => setAnsweringId(party.id) };
  // Whose guest is only worth a place in each row once the list is split between the two.
  const split = new Set(parties.data.flatMap((p) => p.side ?? [])).size > 1 ? couple : null;
  const needle = query.trim().toLowerCase();
  const visible = [...parties.data]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((p) => (filter === "all" || guestStatus(p) === filter) && (!needle || p.displayName.toLowerCase().includes(needle) || (p.seatLabel ?? "").toLowerCase().includes(needle)));

  const unsent = parties.data.filter((p) => guestStatus(p) === "not-shared");
  const chips = [
    { value: "all", label: "All", count: parties.data.length },
    ...[...STATUS_ORDER, "revoked" as const].filter((s) => counts[s]).map((s) => ({ value: s, label: STATUS[s].label, count: counts[s] })),
  ];

  return (
    <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <section aria-label="Replies" className="rounded-xl bg-surface px-5 py-6 shadow-rest md:px-8">
        <ReplyCount eventId={eventId} empty={null} only={filter === "all" || filter === "revoked" ? null : STATUS[filter].leaf} />
      </section>
      <QuickAdd eventId={eventId} onSend={actions.send} onMore={onAddFirst} />
      {unsent.length > 1 && invitation.data ? (
        <section aria-label="Not sent yet" className="flex flex-wrap items-center justify-between gap-3 px-1">
          <p>
            <b className="font-semibold">{unsent.length} families</b> are waiting for their invitation.
          </p>
          <Button variant="accent" icon={<Send className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setSending(true)}>
            Send them one by one
          </Button>
        </section>
      ) : null}
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <SearchField hideLabel label="Find a guest (press /)" value={query} onValueChange={setQuery} placeholder="Find a name or table" count={needle ? visible.length : undefined} countText={(n) => `${n} ${n === 1 ? "guest matches" : "guests match"}`} />
        <Button variant="secondary" size="icon" className="size-12" aria-label="Export this list as CSV" title="Export CSV" onClick={() => downloadGuestCsv(visible, couple)} disabled={visible.length === 0}>
          <Download className="size-5" strokeWidth={1.75} aria-hidden />
        </Button>
        <FilterChips className="col-span-2 max-md:-mx-(--gutter) max-md:flex-nowrap max-md:overflow-x-auto max-md:px-(--gutter) max-md:pb-1 max-md:[scrollbar-width:none]" aria-label="Show guests" value={filter} onValueChange={(v) => setFilter(v as Filter)} options={chips} />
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
        <ul className="grid grid-cols-[minmax(0,1fr)] divide-y divide-border overflow-hidden rounded-xl bg-surface shadow-rest">
          {visible.map((party) => (
            <GuestRow key={party.id} party={party} actions={actions} couple={split} />
          ))}
        </ul>
      )}

      <AlertDialog open={revoking !== null} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent
          title={`Turn off ${revoking?.displayName ?? "this guest"}'s link?`}
          description="They won't be able to open the invitation. You can turn it back on later."
          confirmLabel="Turn off link"
          onConfirm={() => revoking && revoke.mutate({ id: revoking.id })}
        />
      </AlertDialog>

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent
          title={`Remove ${removing?.displayName ?? "this guest"}?`}
          description="Their link stops working and their reply is deleted. This can't be undone."
          confirmLabel="Remove guest"
          onConfirm={() => removing && remove.mutate({ id: removing.id })}
        />
      </AlertDialog>

      <EditGuestDialog eventId={eventId} party={editing} onClose={() => setEditing(null)} />
      <GuestLinkDialog party={linkOf} onClose={() => setLinkOf(null)} onCopy={share.copy} />
      <ReplyDialog eventId={eventId} party={parties.data.find((p) => p.id === answeringId) ?? null} onClose={() => setAnsweringId(null)} />

      <PrintDialog
        invitationId={eventId}
        guestId={printing?.id}
        open={printing !== null}
        onOpenChange={(open) => !open && setPrinting(null)}
      />
      {invitation.data ? <SendQueue eventId={eventId} card={invitation.data.card} parties={unsent} open={sending} onOpenChange={setSending} /> : null}
      {village.dialog}
    </div>
  );
}
