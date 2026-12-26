import type { Village } from "@invite-me/api/invites/village";
import { Button, Dialog, DialogClose, DialogContent } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { ORPCError } from "@orpc/client";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { Sheaf } from "@/components/betel";
import { orpc } from "@/utils/orpc";

/** 50 more, matching the server. */
const MORE_SEATS = 50;

/**
 * Stops a change that would fill the wedding past its seat limit, asks about the village, and on a yes raises
 * the limit and tries the change again. Hand a mutation's error to `stopped`; it says whether it was this one.
 */
export function useVillageGate(eventId: string) {
  const [asked, setAsked] = useState<{ village: Village; retry: () => void } | null>(null);
  const raise = useMutation(
    orpc.parties.raiseLimit.mutationOptions({
      onSuccess: () => {
        setAsked(null);
        asked?.retry();
      },
      onError: (error) => toast.error("Couldn't add more seats", { description: error.message }),
    }),
  );

  function stopped(error: Error, retry: () => void) {
    if (!(error instanceof ORPCError) || error.code !== "VILLAGE_FULL") return false;
    setAsked({ village: error.data as Village, retry });
    return true;
  }

  const side = asked?.village.side;
  const who = side === 1 ? "The bride's side" : side === 2 ? "The groom's side" : "This guest list";
  const dialog = (
    <Dialog open={asked !== null} onOpenChange={(open) => !open && setAsked(null)}>
      <DialogContent
        title="Are you feeding a whole village?"
        description={`${who} is full at ${asked?.village.limit} seats. Nothing was added yet.`}
        size="md"
        footer={
          <>
            <DialogClose render={<Button variant="secondary" />}>No, go back</DialogClose>
            <Button loading={raise.isPending} onClick={() => asked && raise.mutate({ eventId, side: asked.village.side })}>
              Yes, add {MORE_SEATS} more seats
            </Button>
          </>
        }
      >
        <Sheaf counts={{ coming: 90, maybe: 0, declined: 0, waiting: 0 }} label="A very large sheaf of betel leaves" className="mx-auto max-w-xs" />
      </DialogContent>
    </Dialog>
  );
  return { stopped, dialog };
}
