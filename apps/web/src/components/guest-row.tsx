import type { PartyView } from "@invite-me/api/invites/store";
import { Button, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, buttonStyles } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { ClipboardCheck, Copy, Link2, Link2Off, MoreHorizontal, Pencil, Printer, QrCode, Send, Share2, Trash2, Unlink } from "lucide-react";

import { Sprig } from "@/components/betel";
import { partyLeaves } from "@/lib/party-leaves";
import { STATUS, guestStatus } from "@/components/guest-status";
import { type Couple, RELATION_LABELS, seatCount, whoseGuest } from "@/lib/guest-labels";

export type GuestActions = {
  copy: (party: PartyView) => void;
  /** The phone's share sheet, or WhatsApp. */
  send: (party: PartyView) => void;
  whatsapp: (party: PartyView) => void;
  showLink: (party: PartyView) => void;
  print: (party: PartyView) => void;
  edit: (party: PartyView) => void;
  revoke: (party: PartyView) => void;
  restore: (party: PartyView) => void;
  remove: (party: PartyView) => void;
  /** Record what they told the host. */
  answer: (party: PartyView) => void;
};

/** "just now", "5 min ago", "3 h ago", "yesterday", "4 days ago", then a short date. */
export function relativeTime(at: number, now = Date.now()): string {
  const minutes = Math.round((now - at) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Where things stand with their link, or for someone invited in person, with their answer. */
function activityLine(party: PartyView) {
  const recorded = party.rsvp !== "pending" && party.rsvpBy === "host";
  if (party.offline) return recorded ? "Invited in person, answer recorded" : party.rsvp === "pending" ? "No answer yet" : "Invited in person";
  const times = party.opens === 1 ? "opened once" : `opened ${party.opens} times`;
  const opened = party.opens === 0 ? null : party.lastOpenedAt ? `${times} ${relativeTime(party.lastOpenedAt)}` : times;
  if (recorded) return opened ? `Recorded for them, ${opened}` : "Answer recorded for them";
  if (opened) return opened[0]!.toUpperCase() + opened.slice(1);
  return party.shared ? "Not opened yet" : "Link not sent yet";
}

/** Everything but the one primary action. A guest whose link is off can't be sent anything, so sharing is left out. */
function MoreItems({ party, actions }: { party: PartyView; actions: GuestActions }) {
  const remove = (
    <MenuItem danger onClick={() => actions.remove(party)}>
      <Trash2 className="size-5" strokeWidth={1.75} aria-hidden /> Remove guest
    </MenuItem>
  );
  const edit = (
    <MenuItem onClick={() => actions.edit(party)}>
      <Pencil className="size-5" strokeWidth={1.75} aria-hidden /> Edit guest
    </MenuItem>
  );
  if (party.revoked) {
    return (
      <>
        <MenuItem onClick={() => actions.restore(party)}>
          <Link2 className="size-5" strokeWidth={1.75} aria-hidden /> Turn link back on
        </MenuItem>
        {edit}
        <MenuSeparator />
        {remove}
      </>
    );
  }
  const print = (
    <MenuItem onClick={() => actions.print(party)}>
      <Printer className="size-5" strokeWidth={1.75} aria-hidden /> Print their card
    </MenuItem>
  );
  return (
    <>
      <MenuItem onClick={() => actions.answer(party)}>
        <ClipboardCheck className="size-5" strokeWidth={1.75} aria-hidden /> Record their answer
      </MenuItem>
      {edit}
      {party.offline ? (
        <>
          {print}
          <MenuSeparator />
        </>
      ) : (
        <>
          <MenuItem onClick={() => actions.whatsapp(party)}>
            <Share2 className="size-5" strokeWidth={1.75} aria-hidden /> Share on WhatsApp
          </MenuItem>
          <MenuItem onClick={() => actions.copy(party)}>
            <Copy className="size-5" strokeWidth={1.75} aria-hidden /> Copy link
          </MenuItem>
          <MenuItem onClick={() => actions.showLink(party)}>
            <QrCode className="size-5" strokeWidth={1.75} aria-hidden /> Link and QR code
          </MenuItem>
          {print}
          <MenuSeparator />
          <MenuItem onClick={() => actions.revoke(party)}>
            <Unlink className="size-5" strokeWidth={1.75} aria-hidden /> Turn off link
          </MenuItem>
        </>
      )}
      {remove}
    </>
  );
}

/** `couple` is passed only when guests are split between the two, so the rows don't all say the same name. */
type RowProps = { party: PartyView; actions: GuestActions; couple: Couple | null };

function facts(party: PartyView, couple: Couple | null) {
  return [party.seatLabel, party.relation ? RELATION_LABELS[party.relation] : null, whoseGuest(party.side, couple), party.rules ? `Note: ${party.rules}` : null].filter(Boolean).join(", ");
}

/**
 * One family. Its sprig, a leaf for every seat, is the answer and the button that changes it. Sending is the one
 * action that stands out, and only until the link has gone.
 */
export function GuestRow({ party, actions, couple }: RowProps) {
  const status = guestStatus(party);
  const seats = party.rsvp === "yes" && party.seats > 1 ? `${party.confirmedSeats} of ${party.seats} coming` : status === "revoked" ? STATUS.revoked.label : `${STATUS[status].label}, ${seatCount(party.seats)}`;
  const rest = facts(party, couple);
  const waiting = status === "not-shared";
  return (
    <li className="flex items-center gap-1 py-1.5 pr-2 md:gap-2 md:pr-4">
      <button
        type="button"
        aria-haspopup="dialog"
        disabled={party.revoked}
        onClick={() => actions.answer(party)}
        aria-label={`${party.displayName}: ${seats}. Record their answer`}
        className="group grid min-w-0 flex-1 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-2 rounded-md py-2 pl-2 text-left transition-colors duration-(--duration-fast) enabled:hover:bg-sunken md:grid-cols-[6rem_minmax(0,1fr)_minmax(0,14rem)] md:gap-x-4 md:pl-3"
      >
        <span className="transition-transform duration-(--duration-base) ease-(--ease-out) group-enabled:group-hover:-rotate-3 group-active:scale-90">
          {party.revoked ? <Link2Off className="mx-auto size-5 text-text-muted" strokeWidth={1.75} aria-hidden /> : <Sprig counts={partyLeaves(party)} className="w-full text-border-strong" />}
        </span>
        <span className="grid min-w-0">
          <span className={cn("break-words text-body font-semibold leading-snug", party.revoked && "text-text-muted")}>{party.displayName}</span>
          <span className="text-label text-text-muted">{seats}</span>
          {rest ? <span className="truncate text-label text-text-muted">{rest}</span> : null}
        </span>
        <span className="text-label text-text-muted max-md:hidden">{waiting ? null : activityLine(party)}</span>
      </button>
      {party.revoked || party.offline ? null : waiting ? (
        <Button variant="accent" className="px-4" icon={<Send className="size-4" strokeWidth={2} aria-hidden />} aria-label={`Send ${party.displayName} their invitation`} onClick={() => actions.send(party)}>
          Send
        </Button>
      ) : party.rsvp === "pending" ? (
        <Button variant="ghost" size="icon" aria-label={`Send ${party.displayName} a reminder`} title="Send again" onClick={() => actions.send(party)}>
          <Send className="size-5" strokeWidth={1.75} aria-hidden />
        </Button>
      ) : null}
      <Menu>
        <MenuTrigger className={buttonStyles({ variant: "ghost", size: "icon" })} aria-label={`More actions for ${party.displayName}`}>
          <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
        </MenuTrigger>
        <MenuContent>
          <MoreItems party={party} actions={actions} />
        </MenuContent>
      </Menu>
    </li>
  );
}
