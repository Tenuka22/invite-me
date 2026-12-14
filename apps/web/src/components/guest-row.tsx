import type { PartyView } from "@invite-me/api/invites/store";
import { Copy, Link2, MoreVertical, Printer, Share2, UserX } from "lucide-react";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";

import { AgeAvatar } from "@/components/age-figure";
import { guestStatus, StatusBadge } from "@/components/guest-status";
import { canNativeShare } from "@/components/guest-share";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, buttonStyles } from "@invite-me/ui/components";

const ICON_BUTTON = buttonStyles({ variant: "ghost", size: "icon" });

export type GuestActions = {
  copy: (party: PartyView) => void;
  share: (party: PartyView) => void;
  whatsapp: (party: PartyView) => void;
  showLink: (party: PartyView) => void;
  print: (party: PartyView) => void;
  revoke: (party: PartyView) => void;
};

/** "just now", "5 min ago", "3 h ago", "Yesterday", "4 days ago", then a short date. */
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

/** Below this content width a row drops its text labels and moves Share into More. */
const LABELLED_MIN_WIDTH = 448;

/** One measurement per row, so the buttons and the portalled More menu read the same value (container queries cannot reach portals). */
function useCompactRow(ref: RefObject<HTMLLIElement | null>) {
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < LABELLED_MIN_WIDTH));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return compact;
}

/** One guest: avatar, name, seats, note, status and, once opened, how often and when. Never shows the raw URL. */
export function GuestRow({ party, actions }: { party: PartyView; actions: GuestActions }) {
  const status = guestStatus(party);
  const row = useRef<HTMLLIElement>(null);
  const compact = useCompactRow(row);
  const meta = [`${party.seats} seat${party.seats === 1 ? "" : "s"}`, party.seatLabel].filter(Boolean).join(" · ");
  const opened =
    party.opens > 0 ? `Opened ${party.opens > 1 ? `${party.opens}×` : "once"}${party.lastOpenedAt ? ` · ${relativeTime(party.lastOpenedAt)}` : ""}` : null;
  return (
    <li ref={row} className="@container flex items-start justify-between gap-1 px-3 py-2 @md:items-center @md:gap-3 @md:px-4 @md:py-3">
      <div className="flex min-w-0 flex-1 items-start gap-3 py-1">
        <AgeAvatar
          group={party.ageGroup ?? "adult"}
          name={party.displayName}
          gender={party.gender}
          couple={party.invitedAs === "couple"}
          className="size-11 shrink-0 @max-sm:hidden"
        />
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5">
          <p className="font-medium leading-snug [overflow-wrap:anywhere]">{party.displayName}</p>
          <p className="break-words text-label text-text-muted tabular-nums">{meta}</p>
          {party.rules ? (
            <p className="truncate text-label text-text-muted" title={party.rules}>
              Note: {party.rules}
            </p>
          ) : null}
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusBadge status={status} />
            {opened ? <span className="text-label text-text-muted tabular-nums">{opened}</span> : null}
          </div>
        </div>
      </div>
      {party.revoked ? null : (
        <div className="flex shrink-0 items-center">
          <button type="button" className={buttonStyles({ variant: "secondary", size: "icon", className: compact ? undefined : "w-auto px-4" })} aria-label={`Copy link for ${party.displayName}`} onClick={() => actions.copy(party)}>
            <Copy className="size-5" strokeWidth={1.5} aria-hidden />
            {compact ? null : <span>Copy link</span>}
          </button>
          {compact ? null : canNativeShare() ? (
            <button type="button" className={ICON_BUTTON} aria-label={`Share link with ${party.displayName}`} onClick={() => actions.share(party)}>
              <Share2 className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
          ) : (
            <Menu>
              <MenuTrigger className={ICON_BUTTON} aria-label={`Share link with ${party.displayName}`}>
                <Share2 className="size-5" strokeWidth={1.5} aria-hidden />
              </MenuTrigger>
              <MenuContent>
                <MenuItem onClick={() => actions.whatsapp(party)}>Share on WhatsApp</MenuItem>
                <MenuItem onClick={() => actions.copy(party)}>Copy link</MenuItem>
              </MenuContent>
            </Menu>
          )}
          <Menu>
            <MenuTrigger className={ICON_BUTTON} aria-label={`More actions for ${party.displayName}`}>
              <MoreVertical className="size-5" strokeWidth={1.5} aria-hidden />
            </MenuTrigger>
            <MenuContent>
              {compact && canNativeShare() ? (
                <MenuItem onClick={() => actions.share(party)}>
                  <Share2 className="size-5" aria-hidden /> Share link
                </MenuItem>
              ) : null}
              {compact && !canNativeShare() ? (
                <MenuItem onClick={() => actions.whatsapp(party)}>
                  <Share2 className="size-5" aria-hidden /> Share on WhatsApp
                </MenuItem>
              ) : null}
              <MenuItem onClick={() => actions.showLink(party)}>
                <Link2 className="size-5" aria-hidden /> Show link
              </MenuItem>
              <MenuItem onClick={() => actions.print(party)}>
                <Printer className="size-5" aria-hidden /> Print card
              </MenuItem>
              <MenuSeparator />
              <MenuItem danger onClick={() => actions.revoke(party)}>
                <UserX className="size-5" aria-hidden /> Revoke link
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
      )}
    </li>
  );
}
