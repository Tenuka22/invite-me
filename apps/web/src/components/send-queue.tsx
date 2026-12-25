import type { Card } from "@invite-me/api/invites/card";
import type { PartyView } from "@invite-me/api/invites/store";
import { Button, Dialog, DialogClose, DialogContent } from "@invite-me/ui/components";
import { Copy, Send } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { Envelope } from "@/components/envelope";
import { useGuestShare } from "@/components/guest-share";
import { seatCount } from "@/lib/guest-labels";

/** Everyone whose link hasn't gone out, one envelope at a time: send, and the next one is on top. */
export function SendQueue({ eventId, card, parties, open, onOpenChange }: { eventId: string; card: Card; parties: readonly PartyView[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? <Queue eventId={eventId} card={card} parties={parties} /> : null}
    </Dialog>
  );
}

function Queue({ eventId, card, parties }: { eventId: string; card: Card; parties: readonly PartyView[] }) {
  // Sent families leave the caller's list; the pile being worked through stays as it was.
  const [pile] = useState(parties);
  const [at, setAt] = useState(0);
  const [sent, setSent] = useState(0);
  const share = useGuestShare(eventId);
  const party = pile[at];
  const left = pile.length - at;

  async function send(to: PartyView) {
    if (!(await share.send(to))) return;
    setSent((n) => n + 1);
    setAt((n) => n + 1);
  }

  return (
    <DialogContent
      title={party ? "Send invitations" : sent > 0 ? "All sent" : "That's everyone"}
      description={party ? `${left} ${left === 1 ? "family" : "families"} to go` : undefined}
      size="md"
      footer={
        party ? (
          <>
            <Button variant="ghost" onClick={() => setAt((n) => n + 1)}>
              Skip
            </Button>
            <Button variant="secondary" size="icon" aria-label={`Copy ${party.displayName}'s link`} onClick={() => void share.copy(party)}>
              <Copy className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
            <Button className="flex-1" icon={<Send className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => void send(party)}>
              Send invitation
            </Button>
          </>
        ) : (
          <DialogClose render={<Button />}>Done</DialogClose>
        )
      }
    >
      <div className="grid min-h-72 place-items-center overflow-hidden py-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {party ? (
            <motion.div key={party.id} className="grid w-full max-w-72 justify-items-center gap-6" initial={{ y: 28, scale: 0.94, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ x: "120%", rotate: 8, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 28 }}>
              <Envelope card={card} name={party.displayName} />
              <p className="text-text-muted">
                {seatCount(party.seats)}, card in {party.locale === "si" ? "Sinhala" : "English"}
              </p>
            </motion.div>
          ) : (
            <p className="max-w-[28ch] text-center text-text-muted">{sent > 0 ? "Their leaves turn green here as they answer." : "Nobody was sent anything. Their links are still waiting on the list."}</p>
          )}
        </AnimatePresence>
      </div>
    </DialogContent>
  );
}
