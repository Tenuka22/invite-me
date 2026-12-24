import type { PartyView } from "@invite-me/api/invites/store";
import { Button, ListRow, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, TableCell, TableRow, buttonStyles } from "@invite-me/ui/components";
import { ClipboardCheck, Copy, Link2, MoreHorizontal, Pencil, Printer, QrCode, Send, Share2, Trash2, Unlink } from "lucide-react";

import { AgeAvatar } from "@/components/age-figure";
import { PersonFigure } from "@/components/guest-people";
import { canNativeShare } from "@/components/guest-share";
import { StatusButton } from "@/components/guest-status";
import { type Couple, RELATION_LABELS, seatCount, whoseGuest } from "@/lib/guest-labels";

export type GuestActions = {
  copy: (party: PartyView) => void;
  share: (party: PartyView) => void;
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

function Avatar({ party, className }: { party: PartyView; className: string }) {
  if (party.invitedAs === "single" && party.members[0]?.age === "child") return <PersonFigure age="child" gender={party.gender} name={party.displayName} className={className} />;
  return <AgeAvatar group={party.ageGroup ?? "adult"} name={party.displayName} gender={party.gender} couple={party.invitedAs === "couple"} className={className} />;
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

/** Phones and tablets: one row per family. A tap on the answer records it; the button on the right sends their link. */
export function GuestRow({ party, actions, couple }: RowProps) {
  const send = canNativeShare() ? actions.share : actions.whatsapp;
  const seats = party.rsvp === "yes" && party.seats > 1 ? `${party.confirmedSeats} of ${party.seats} coming` : seatCount(party.seats);
  const rest = facts(party, couple);
  return (
    <li>
      <ListRow
        className="px-0 hover:bg-transparent"
        leading={<Avatar party={party} className="size-12" />}
        title={party.displayName}
        meta={
          <>
            {rest ? `${seats}, ${rest}` : seats}
            <span className="block">{activityLine(party)}</span>
          </>
        }
        status={<StatusButton party={party} onClick={() => actions.answer(party)} />}
        primaryAction={
          party.revoked ? null : party.offline ? (
            <Button variant="secondary" size="icon" aria-label={`Record ${party.displayName}'s answer`} onClick={() => actions.answer(party)}>
              <ClipboardCheck className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
          ) : (
            <Button variant="secondary" size="icon" aria-label={`Send ${party.displayName} their link`} onClick={() => send(party)}>
              <Send className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
          )
        }
        menuItems={<MoreItems party={party} actions={actions} />}
      />
    </li>
  );
}

/** Desktop: the same family as a dense table row. Copy link is the primary action at a desk. */
export function GuestTableRow({ party, actions, couple }: RowProps) {
  const rest = facts(party, couple);
  return (
    <TableRow>
      <TableCell>
        <span className="flex items-center gap-3">
          <Avatar party={party} className="size-9 shrink-0" />
          <span className="grid min-w-0">
            <span className="font-ceremony text-title leading-tight">{party.displayName}</span>
            {rest ? (
              <span className="max-w-[32ch] truncate text-label text-text-muted" title={rest}>
                {rest}
              </span>
            ) : null}
          </span>
        </span>
      </TableCell>
      <TableCell className="py-1">
        <StatusButton party={party} onClick={() => actions.answer(party)} className="-ml-1 pl-1" />
      </TableCell>
      <TableCell numeric>{party.seats}</TableCell>
      <TableCell numeric>{party.rsvp === "yes" ? party.confirmedSeats : "—"}</TableCell>
      <TableCell className="text-label text-text-muted">{activityLine(party)}</TableCell>
      <TableCell className="text-right">
        <span className="inline-flex items-center gap-1">
          {party.revoked ? null : party.offline ? (
            <Button variant="secondary" size="compact" icon={<ClipboardCheck className="size-4" strokeWidth={1.75} aria-hidden />} onClick={() => actions.answer(party)}>
              Record answer
            </Button>
          ) : (
            <Button variant="secondary" size="compact" icon={<Copy className="size-4" strokeWidth={1.75} aria-hidden />} onClick={() => actions.copy(party)}>
              Copy link
            </Button>
          )}
          <Menu>
            <MenuTrigger className={buttonStyles({ variant: "ghost", size: "icon" })} aria-label={`More actions for ${party.displayName}`}>
              <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
            </MenuTrigger>
            <MenuContent>
              <MoreItems party={party} actions={actions} />
            </MenuContent>
          </Menu>
        </span>
      </TableCell>
    </TableRow>
  );
}
