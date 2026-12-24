import type { PartyView } from "@invite-me/api/invites/store";
import { Button, ListRow, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, TableCell, TableRow, buttonStyles } from "@invite-me/ui/components";
import { Copy, Link2, MoreHorizontal, Printer, Send, Share2, UserX } from "lucide-react";
import type { ReactNode } from "react";

import { AgeAvatar } from "@/components/age-figure";
import { canNativeShare } from "@/components/guest-share";
import { guestStatus, StatusBadge } from "@/components/guest-status";

export type GuestActions = {
  copy: (party: PartyView) => void;
  share: (party: PartyView) => void;
  whatsapp: (party: PartyView) => void;
  showLink: (party: PartyView) => void;
  print: (party: PartyView) => void;
  revoke: (party: PartyView) => void;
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

function activityLine(party: PartyView) {
  if (party.opens === 0) return party.shared ? "Not opened yet" : "Link not sent yet";
  const times = party.opens === 1 ? "Opened once" : `Opened ${party.opens} times`;
  return party.lastOpenedAt ? `${times} · ${relativeTime(party.lastOpenedAt)}` : times;
}

function Avatar({ party, className }: { party: PartyView; className: string }) {
  return <AgeAvatar group={party.ageGroup ?? "adult"} name={party.displayName} gender={party.gender} couple={party.invitedAs === "couple"} className={className} />;
}

/** Everything but the one primary action: share alternatives, the link itself, print, and turning the link off. */
function MoreItems({ party, actions }: { party: PartyView; actions: GuestActions }) {
  return (
    <>
      <MenuItem onClick={() => actions.whatsapp(party)}>
        <Share2 className="size-5" strokeWidth={1.75} aria-hidden /> Share on WhatsApp
      </MenuItem>
      <MenuItem onClick={() => actions.copy(party)}>
        <Copy className="size-5" strokeWidth={1.75} aria-hidden /> Copy link
      </MenuItem>
      <MenuItem onClick={() => actions.showLink(party)}>
        <Link2 className="size-5" strokeWidth={1.75} aria-hidden /> Show link
      </MenuItem>
      <MenuItem onClick={() => actions.print(party)}>
        <Printer className="size-5" strokeWidth={1.75} aria-hidden /> Print their card
      </MenuItem>
      <MenuSeparator />
      <MenuItem danger onClick={() => actions.revoke(party)}>
        <UserX className="size-5" strokeWidth={1.75} aria-hidden /> Turn off link
      </MenuItem>
    </>
  );
}

/** Phones and tablets: one row per family with a single Send action (the share sheet, so WhatsApp is one tap). */
export function GuestRow({ party, actions }: { party: PartyView; actions: GuestActions }) {
  const send = canNativeShare() ? actions.share : actions.whatsapp;
  let meta: ReactNode = [`${party.seats} ${party.seats === 1 ? "seat" : "seats"}`, party.seatLabel].filter(Boolean).join(" · ");
  if (party.rules) meta = `${meta} · Note: ${party.rules}`;
  return (
    <li>
      <ListRow
        className="px-0 hover:bg-transparent"
        leading={<Avatar party={party} className="size-12" />}
        title={party.displayName}
        meta={
          <>
            {meta}
            <span className="block">{activityLine(party)}</span>
          </>
        }
        status={<StatusBadge status={guestStatus(party)} />}
        primaryAction={
          party.revoked ? null : (
            <Button variant="secondary" size="icon" aria-label={`Send ${party.displayName} their link`} onClick={() => send(party)}>
              <Send className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
          )
        }
        menuItems={party.revoked ? undefined : <MoreItems party={party} actions={actions} />}
      />
    </li>
  );
}

/** Desktop: the same family as a dense table row. Copy link is the primary action at a desk. */
export function GuestTableRow({ party, actions }: { party: PartyView; actions: GuestActions }) {
  return (
    <TableRow>
      <TableCell>
        <span className="flex items-center gap-3">
          <Avatar party={party} className="size-9 shrink-0" />
          <span className="grid min-w-0">
            <span className="font-ceremony text-title leading-tight">{party.displayName}</span>
            {party.seatLabel || party.rules ? (
              <span className="max-w-[32ch] truncate text-label text-text-muted" title={party.rules ?? undefined}>
                {[party.seatLabel, party.rules ? `Note: ${party.rules}` : null].filter(Boolean).join(" · ")}
              </span>
            ) : null}
          </span>
        </span>
      </TableCell>
      <TableCell>
        <StatusBadge status={guestStatus(party)} />
      </TableCell>
      <TableCell numeric>{party.seats}</TableCell>
      <TableCell numeric>{party.rsvp === "yes" ? party.confirmedSeats : "—"}</TableCell>
      <TableCell className="text-label text-text-muted">{activityLine(party)}</TableCell>
      <TableCell className="text-right">
        {party.revoked ? null : (
          <span className="inline-flex items-center gap-1">
            <Button variant="secondary" size="compact" icon={<Copy className="size-4" strokeWidth={1.75} aria-hidden />} onClick={() => actions.copy(party)}>
              Copy link
            </Button>
            <Menu>
              <MenuTrigger className={buttonStyles({ variant: "ghost", size: "icon" })} aria-label={`More actions for ${party.displayName}`}>
                <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
              </MenuTrigger>
              <MenuContent>
                <MoreItems party={party} actions={actions} />
              </MenuContent>
            </Menu>
          </span>
        )}
      </TableCell>
    </TableRow>
  );
}
