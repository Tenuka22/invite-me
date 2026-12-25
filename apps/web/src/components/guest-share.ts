import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toast } from "@invite-me/ui/components/toast";
import { keepGuests, patchGuest } from "@/lib/guest-writes";
import { orpc } from "@/utils/orpc";

export function guestLink(party: Pick<PartyView, "guestPath">) {
  return `${window.location.origin}${party.guestPath}`;
}

type Greeted = Pick<PartyView, "displayName" | "locale">;

/** The message sent with a link, in the language of that guest's card. */
export function shareText(party: Greeted, link: string) {
  if (party.locale === "si") return `ආදරණීය ${party.displayName}, අපගේ විවාහ මංගල්‍යයට ඔබට ආදරයෙන් ආරාධනා කරමු. ඔබගේ ආරාධනා පත: ${link}`;
  return `Dear ${party.displayName}, you are invited. Your private invitation: ${link}`;
}

export function whatsappUrl(party: Greeted, link: string) {
  return `https://wa.me/?text=${encodeURIComponent(shareText(party, link))}`;
}

export const canNativeShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

/** Copy and share actions for a guest link. Copying or sharing marks the guest as "shared". */
export function useGuestShare(eventId: string) {
  const queryClient = useQueryClient();
  const markShared = useMutation(
    orpc.parties.markShared.mutationOptions({
      onMutate: async ({ id }) => ({ undo: await patchGuest(queryClient, eventId, id, { shared: true }) }),
      onSuccess: (party) => keepGuests(queryClient, eventId, [party]),
      onError: (error, _input, context) => {
        context?.undo();
        toast.error("Couldn't mark the link as sent", { description: error.message });
      },
    }),
  );
  function noteShared(party: PartyView) {
    if (!party.shared && !party.revoked) markShared.mutate({ id: party.id });
  }
  async function copy(party: PartyView) {
    try {
      await navigator.clipboard.writeText(guestLink(party));
      toast.success("Link copied");
      noteShared(party);
    } catch {
      toast.error("Couldn't copy the link", { description: "Press and hold the link to copy it." });
    }
  }
  /** Opens the phone's share sheet. False when it was closed without sending. */
  async function share(party: PartyView) {
    const link = guestLink(party);
    try {
      await navigator.share({ title: party.locale === "si" ? "ආරාධනා පත" : "Invitation", text: shareText(party, link), url: link });
      noteShared(party);
      return true;
    } catch (error) {
      // Closing the share sheet is not an error.
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Couldn't open sharing");
      return false;
    }
  }
  function openWhatsapp(party: PartyView) {
    window.open(whatsappUrl(party, guestLink(party)), "_blank", "noopener");
    noteShared(party);
  }
  /** The shortest way to send: the phone's share sheet, or WhatsApp where there is none. */
  async function send(party: PartyView) {
    if (canNativeShare()) return share(party);
    openWhatsapp(party);
    return true;
  }
  return { copy, share, openWhatsapp, send };
}
