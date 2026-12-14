import type { Card } from "@invite-me/api/invites/card";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";

import { InvitationCard } from "@/components/invitation-card";

/**
 * The invitation on its own, as large as the screen allows: no panel around it, just the card on a
 * dimmed backdrop with a close button. Escape, the button or a click outside closes it.
 */
export function CardPreview({ card, open, onOpenChange }: { card: Card; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-(--z-modal) bg-overlay transition-opacity duration-(--duration-slow) data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <Dialog.Popup className="fixed inset-0 z-(--z-modal) grid place-items-center p-4 outline-none transition-[opacity,transform] duration-(--duration-slow) ease-out data-starting-style:scale-[0.98] data-starting-style:opacity-0 data-ending-style:opacity-0 md:p-8">
          <Dialog.Title className="sr-only">Invitation preview</Dialog.Title>
          {/* Clicking the empty space around the card closes it, like the backdrop. */}
          <div aria-hidden className="absolute inset-0" onClick={() => onOpenChange(false)} />
          <div className="relative w-[min(100%,calc((100dvh-4rem)*9/16))]">
            <InvitationCard card={card} mode="print" className="rounded-lg shadow-overlay" />
          </div>
          <Dialog.Close
            aria-label="Close preview"
            className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-surface-raised text-text shadow-overlay hover:bg-sunken md:right-6 md:top-6"
          >
            <X className="size-5" strokeWidth={1.75} aria-hidden />
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
