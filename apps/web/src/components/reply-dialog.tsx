import type { RsvpStatus } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { AlertDialog, AlertDialogContent, Button, Dialog, DialogContent, NumberField } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { Leaf, type LeafState } from "@/components/betel";
import { answerText } from "@/lib/guest-labels";
import { answered, keepGuests, patchGuest } from "@/lib/guest-writes";
import { orpc } from "@/utils/orpc";

/** Up to this many seats, every head count is its own button. */
const COUNT_BUTTONS_MAX = 10;

type Answer = { rsvp: RsvpStatus; confirmedSeats: number };

/** Records what a guest told the host in person or by phone. */
export function ReplyDialog({ eventId, party, onClose }: { eventId: string; party: PartyView | null; onClose: () => void }) {
  return (
    <Dialog open={party !== null} onOpenChange={(open) => !open && onClose()}>
      {party ? (
        <DialogContent title="Record their answer" description={`What ${party.displayName} told you.`} size="sm">
          <ReplyChoices eventId={eventId} party={party} onSaved={onClose} />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

const ANSWER =
  "grid min-h-28 content-center justify-items-center gap-2 rounded-lg key key-paper px-1 text-label font-bold disabled:opacity-60 aria-pressed:[--key:var(--young)] aria-pressed:text-[#12392a]";
const COUNT =
  "grid h-12 min-w-12 place-items-center rounded-md key key-paper px-3 text-body font-bold tabular-nums disabled:opacity-60 aria-pressed:[--key:var(--young)] aria-pressed:text-[#12392a]";

/** The four answers. One tap saves; an answer the guest gave online is only replaced after asking. */
export function ReplyChoices({ eventId, party, onSaved }: { eventId: string; party: PartyView; onSaved: (party: PartyView) => void }) {
  const queryClient = useQueryClient();
  const list = orpc.parties.list.queryOptions({ input: { eventId } });
  const [several, setSeveral] = useState(party.confirmedSeats || party.seats);
  const [replacing, setReplacing] = useState<{ theirs: PartyView; with: Answer } | null>(null);
  const record = useMutation(
    orpc.parties.recordReply.mutationOptions({
      // One at a time for each guest, in the order tapped, so the last tap is the one that stays.
      scope: { id: `reply-${party.id}` },
      // `party` shows the new answer as soon as it is patched, so the old one is kept here.
      onMutate: async ({ status, headCount }) => ({ before: party, undo: await patchGuest(queryClient, eventId, party.id, answered(status, headCount)) }),
      onSuccess: async (next, _input, { before }) => {
        setReplacing(null);
        await keepGuests(queryClient, eventId, [next]);
        toast.success(next.rsvp === "pending" ? "Answer cleared" : "Answer recorded", {
          description: `${next.displayName}: ${answerText(next)}`,
          // An answer the guest gave is theirs; only what a host recorded can be put back.
          action: before.rsvpBy === "guest" ? undefined : { label: "Undo", onClick: () => record.mutate({ id: before.id, status: before.rsvp, headCount: before.rsvp === "yes" ? before.confirmedSeats : undefined }) },
        });
        onSaved(next);
      },
      onError: (error, input, context) => {
        context?.undo();
        toast.error("Couldn't record the answer", { description: error.message, action: { label: "Try again", onClick: () => record.mutate(input) } });
      },
    }),
  );
  const save = ({ rsvp, confirmedSeats }: Answer) => record.mutate({ id: party.id, status: rsvp, headCount: rsvp === "yes" ? confirmedSeats : undefined });

  // The guest may have answered since the list last loaded, so look again before replacing anything.
  const check = useMutation({
    mutationFn: async (answer: Answer) => ({ answer, now: (await queryClient.fetchQuery({ ...list, staleTime: 0 })).find((p) => p.id === party.id) ?? party }),
    onSuccess: ({ answer, now }) => {
      if (now.rsvp === answer.rsvp && now.confirmedSeats === answer.confirmedSeats) onSaved(now);
      else if (now.rsvp !== "pending" && now.rsvpBy !== "host") setReplacing({ theirs: now, with: answer });
      else save(answer);
    },
    onError: () => toast.error("Couldn't record the answer", { description: "Check your connection and try again." }),
  });
  const busy = check.isPending || record.isPending;
  const pick = (rsvp: RsvpStatus, confirmedSeats = 0) => check.mutate({ rsvp, confirmedSeats });

  const answer = (rsvp: RsvpStatus, leaf: LeafState, label: string, count?: number): ReactNode => (
    <button type="button" disabled={busy} aria-pressed={party.rsvp === rsvp && (rsvp !== "yes" || party.confirmedSeats === party.seats)} onClick={() => pick(rsvp, count)} className={ANSWER}>
      <Leaf state={leaf} className="h-12 w-10" />
      {label}
    </button>
  );

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {busy ? "Saving the answer…" : record.isError ? "The answer wasn't saved." : ""}
      </p>
      <div aria-busy={busy} className="grid gap-5 pt-1">
        <div role="group" aria-label="Their answer" className="grid grid-cols-3 gap-2">
          {answer("yes", "coming", party.seats === 1 ? "Coming" : party.seats === 2 ? "Both coming" : `All ${party.seats} coming`, party.seats)}
          {answer("maybe", "maybe", "Maybe")}
          {answer("no", "declined", "Can't come")}
        </div>
        {party.seats > 1 ? (
          <div className="grid gap-2">
            <p id="how-many" className="text-label text-text-muted">
              Only some of them?
            </p>
            {party.seats <= COUNT_BUTTONS_MAX ? (
              <div role="group" aria-labelledby="how-many" className="flex flex-wrap gap-2">
                {Array.from({ length: party.seats - 1 }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" disabled={busy} aria-pressed={party.rsvp === "yes" && party.confirmedSeats === n} aria-label={`${n} coming`} onClick={() => pick("yes", n)} className={COUNT}>
                    {n}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <NumberField label="People coming" value={several} onValueChange={setSeveral} min={1} max={party.seats} />
                <Button variant="secondary" loading={busy} onClick={() => pick("yes", several)}>
                  {several === party.seats ? `All ${several} coming` : `${several} coming`}
                </Button>
              </div>
            )}
          </div>
        ) : null}
        {party.rsvp === "pending" ? null : (
          <Button variant="ghost" className="justify-self-center" disabled={busy} onClick={() => pick("pending")}>
            Clear the answer
          </Button>
        )}
      </div>

      <AlertDialog open={replacing !== null} onOpenChange={(open) => !open && setReplacing(null)}>
        <AlertDialogContent
          title={replacing?.with.rsvp === "pending" ? "Clear their own answer?" : "Replace their own answer?"}
          description={
            replacing
              ? `${party.displayName} answered on their invitation: ${answerText(replacing.theirs)}. ${replacing.with.rsvp === "pending" ? "Clearing it means they have no answer." : `You are changing it to: ${answerText({ ...replacing.with, seats: party.seats })}.`}`
              : ""
          }
          confirmLabel={replacing?.with.rsvp === "pending" ? "Clear it" : "Replace it"}
          loading={record.isPending}
          onConfirm={() => replacing && save(replacing.with)}
        />
      </AlertDialog>
    </>
  );
}
