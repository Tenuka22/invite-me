import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Plus, RotateCw, Send } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { Leaf, type LeafState, Sheaf } from "@/components/betel";
import { AddGuestDialog, EditGuestDialog } from "@/components/add-guest-dialog";
import { GuestLinkDialog } from "@/components/guest-link-dialog";
import { guestLink, useGuestShare } from "@/components/guest-share";
import { add } from "@/components/family-list";
import { partyLeaves } from "@/lib/party-leaves";
import { GuestRow } from "@/components/guest-row";
import { guestStatus, STATUS } from "@/components/guest-status";
import { WorkspacePage } from "@/components/workspace-frame";
import { PrintDialog } from "@/components/print-dialog";
import { ReplyDialog } from "@/components/reply-dialog";
import { SendQueue } from "@/components/send-queue";
import { GuestRowsSkeleton, Line } from "@/components/skeletons";
import { toast } from "@invite-me/ui/components/toast";
import {
  AlertDialog,
  AlertDialogContent,
  Button,
  EmptyState,
  Pager,
  SearchField,
  usePages,
} from "@invite-me/ui/components";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { cn } from "@invite-me/ui/lib/utils";
import { downloadCsv } from "@/lib/csv";
import { countsChanged, keepGuests, patchGuest } from "@/lib/guest-writes";
import { useVillageGate } from "@/components/village-gate";
import { type Couple, LANGUAGES, RELATION_LABELS, peopleText, seatCount, useCouple } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";
import { orpc } from "@/utils/orpc";

/** The four answers, which are also the four ways to narrow the list. */
const ANSWERS: { state: LeafState; label: string; rsvp: PartyView["rsvp"] }[] = [
  { state: "coming", label: "Coming", rsvp: "yes" },
  { state: "waiting", label: "No reply", rsvp: "pending" },
  { state: "maybe", label: "Maybe", rsvp: "maybe" },
  { state: "declined", label: "Can't come", rsvp: "no" },
];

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

export function GuestList({ eventId }: { eventId: string }) {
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
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LeafState | null>(null);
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

  const seats = useMemo(() => add((parties.data ?? []).filter((p) => !p.revoked).map(partyLeaves)), [parties.data]);
  const addButton = (
    <Button size="lg" disabled={!parties.data} icon={<Plus className="size-5" aria-hidden />} onClick={() => setAdding(true)}>
      Add guests
    </Button>
  );
  const page = (line: ReactNode, action: ReactNode, body: ReactNode) => (
    <WorkspacePage title="Guests" line={line} action={action} sheet={false}>
      {body}
      <AddGuestDialog eventId={eventId} open={adding} onOpenChange={setAdding} />
    </WorkspacePage>
  );

  if (parties.isError && !parties.data) {
    return page(
      "\u00a0",
      null,
      <EmptyState
        title="Couldn't load your guests"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" icon={<RotateCw className="size-5" aria-hidden />} onClick={() => parties.refetch()}>
            Retry
          </Button>
        }
      />,
    );
  }
  if (!parties.data) return page(<Line className="w-40" />, addButton, <GuestRowsSkeleton />);
  if (parties.data.length === 0) {
    return page(
      "Nobody is invited yet",
      null,
      <section aria-labelledby="no-guests" className="grid justify-items-center gap-4 rounded-xl bg-surface px-6 py-10 text-center shadow-rest">
        <Sheaf counts={{ coming: 0, maybe: 0, declined: 0, waiting: 14 }} label="An empty bulath heppuwa" className="mx-auto w-full max-w-72" />
        <h2 id="no-guests" className="font-ceremony text-heading">Who will you ask first?</h2>
        <p className="max-w-[40ch] text-text-muted">Every seat is a leaf. It turns green when they say yes.</p>
        {addButton}
      </section>,
    );
  }

  const actions = { copy: share.copy, send: (party: PartyView) => void share.send(party), whatsapp: share.openWhatsapp, showLink: setLinkOf, print: setPrinting, edit: setEditing, revoke: setRevoking, restore: (party: PartyView) => restore.mutate({ id: party.id }), remove: setRemoving, answer: (party: PartyView) => setAnsweringId(party.id) };
  // Whose guest is only worth a place in each row once the list is split between the two.
  const split = new Set(parties.data.flatMap((p) => p.side ?? [])).size > 1 ? couple : null;
  const needle = query.trim().toLowerCase();
  const visible = [...parties.data]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((p) => (filter === null || (!p.revoked && ANSWERS.find((a) => a.state === filter)!.rsvp === p.rsvp)) && (!needle || p.displayName.toLowerCase().includes(needle) || (p.seatLabel ?? "").toLowerCase().includes(needle)));

  const unsent = parties.data.filter((p) => guestStatus(p) === "not-shared");
  const invited = parties.data.filter((p) => !p.revoked).length;
  const total = seats.coming + seats.maybe + seats.declined + seats.waiting;

  return page(
    `${invited} ${invited === 1 ? "family" : "families"}, ${seatCount(total)}`,
    addButton,
    <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {/* How many, and the way to see only them: one thing, not two. */}
      <div role="group" aria-label="Show guests by their answer" className="grid grid-cols-2 gap-1.5 rounded-xl bg-surface p-1.5 shadow-rest md:grid-cols-4">
        {ANSWERS.map(({ state, label }) => {
          const on = filter === state;
          return (
            <button key={state} type="button" aria-pressed={on} onClick={() => setFilter(on ? null : state)} className={cn("flex min-h-18 items-center gap-3 rounded-lg px-3 text-left transition-[background-color,opacity] duration-(--duration-fast) md:px-4", on ? "bg-young text-[#12392a]" : "hover:bg-sunken", filter && !on && "opacity-60")}>
              <Leaf state={state} className="h-12 w-9 shrink-0" />
              <span className="grid">
                <AnimatedNumber value={seats[state]} startOnView={false} className="font-ceremony text-display leading-none tabular-nums" />
                <span className="text-label font-semibold">{label}</span>
              </span>
            </button>
          );
        })}
      </div>
      {unsent.length > 0 && invitation.data ? (
        <section aria-label="Not sent yet" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-young py-3 pl-5 pr-3 text-[#12392a]">
          <p>
            <b className="font-semibold">{unsent.length === 1 ? unsent[0]!.displayName : `${unsent.length} families`}</b> {unsent.length === 1 ? "hasn't" : "haven't"} been sent their invitation.
          </p>
          <Button variant="secondary" icon={<Send className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setSending(true)}>
            Send now
          </Button>
        </section>
      ) : null}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
        <SearchField hideLabel label="Find a guest (press /)" value={query} onValueChange={setQuery} placeholder="Find a name or table" count={needle ? visible.length : undefined} countText={(n) => `${n} ${n === 1 ? "guest matches" : "guests match"}`} />
        <Button variant="secondary" className="h-12" icon={<Download className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => downloadGuestCsv(visible, couple)} disabled={visible.length === 0}>
          Excel
        </Button>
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
                setFilter(null);
              }}
            >
              Clear search
            </Button>
          }
        />
      ) : (
        <GuestPages parties={visible} listKey={`${filter} ${needle}`} render={(party) => <GuestRow key={party.id} party={party} actions={actions} couple={split} />} />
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
    </div>,
  );
}

/** The guests a page at a time, so a list of hundreds stays quick to draw and easy to keep your place in. */
function GuestPages({ parties, listKey, render }: { parties: readonly PartyView[]; listKey: string; render: (party: PartyView) => ReactNode }) {
  const { rows, top, pager } = usePages(parties, 25, listKey);
  return (
    <div ref={top} className="grid scroll-mt-24 grid-cols-[minmax(0,1fr)] gap-4">
      <ul className="grid grid-cols-[minmax(0,1fr)] divide-y divide-border overflow-hidden rounded-xl bg-surface shadow-rest">{rows.map(render)}</ul>
      <Pager {...pager} noun="guests" />
    </div>
  );
}
