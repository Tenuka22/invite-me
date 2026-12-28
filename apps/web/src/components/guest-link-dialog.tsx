import type { PartyView } from "@invite-me/api/invites/store";
import { Button, Dialog, DialogContent } from "@invite-me/ui/components";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Copy, Download } from "lucide-react";
import type { CSSProperties } from "react";

import { guestLink } from "@/components/guest-share";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { QrBloom, saveCode, useQrBloom } from "@/components/qr-bloom";
import { orpc } from "@/utils/orpc";

/** A guest's private link, as a code in their invitation's colours and as text. */
export function GuestLinkDialog({ party, onClose, onCopy }: { party: PartyView | null; onClose: () => void; onCopy: (party: PartyView) => void }) {
  return (
    <Dialog open={party !== null} onOpenChange={(open) => !open && onClose()}>
      {party ? <LinkContent party={party} onCopy={onCopy} /> : null}
    </Dialog>
  );
}

function LinkContent({ party, onCopy }: { party: PartyView; onCopy: (party: PartyView) => void }) {
  const link = guestLink(party);
  const card = useQuery(orpc.invitations.get.queryOptions({ input: party.eventId ? { id: party.eventId } : skipToken })).data?.card;
  const bloom = useQrBloom(link, card);
  const { code, theme, art, failed } = bloom;
  return (
    <DialogContent
      title="Guest link"
      description={`Only for ${party.displayName}. They scan it with their phone's camera.`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" disabled={!art || !card} icon={<Download className="size-5" aria-hidden />} onClick={() => art && theme && card && saveCode(code, art, theme, { title: invitationTitle(card), date: invitationDate(card), guest: party.displayName })}>
            Save QR code
          </Button>
          <Button icon={<Copy className="size-5" aria-hidden />} onClick={() => onCopy(party)}>
            Copy link
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] justify-items-center gap-3">
        {/* As wide as the dialog, so a phone reads it from across a table; never so tall that part of it is out of sight. */}
        <div className="grid w-full max-w-[max(17rem,calc(100svh-24rem))] gap-3 rounded-xl p-3 text-center shadow-raised transition-colors" style={{ background: theme?.field ?? "var(--sunken)", color: theme?.onField } as CSSProperties}>
          <p className="truncate font-ceremony text-title leading-tight">{card ? invitationTitle(card) : "\u00a0"}</p>
          {failed ? <p className="text-label">The code couldn't be drawn. Copy the link instead.</p> : <QrBloom bloom={bloom} label={`QR code for ${party.displayName}'s link`} />}
          <p className="break-words font-semibold leading-tight">For {party.displayName}</p>
        </div>
        <p className="w-full truncate text-center text-label text-text-muted" title={link}>
          {link}
        </p>
        <a href="https://github.com/annnguyentt/vibe-coding/tree/main/bloom-qr" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center text-caption text-text-muted underline underline-offset-2">
          Bouquet by Ann Nguyen
        </a>
      </div>
    </DialogContent>
  );
}
