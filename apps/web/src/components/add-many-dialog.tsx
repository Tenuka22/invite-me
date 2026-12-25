import { type ParsedGuest, isFamily, parseGuests } from "@invite-me/api/invites/parse-guests";
import { MAX_BULK, type Side } from "@invite-me/api/invites/party";
import { Button, Dialog, DialogClose, DialogContent, Field, Textarea } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { InviteFields, SideField } from "@/components/invite-fields";
import type { Language } from "@/lib/guest-labels";
import { keepGuests } from "@/lib/guest-writes";
import { useVillageGate } from "@/components/village-gate";
import { useParties } from "@/lib/use-parties";
import { orpc } from "@/utils/orpc";

/** Paste a whole guest list. Everyone gets their own link, as if they were added one by one. */
export function AddManyDialog({ eventId, open, onOpenChange }: { eventId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? <AddMany eventId={eventId} onDone={() => onOpenChange(false)} /> : null}
    </Dialog>
  );
}

/** A pasted line says nothing about age, so none is saved. */
export function toParty({ displayName, seats }: Pick<ParsedGuest, "displayName" | "seats">) {
  const family = seats > 2 || isFamily(displayName);
  return {
    displayName,
    invitedAs: family ? ("group" as const) : seats === 2 ? ("couple" as const) : ("single" as const),
    groupSize: family ? seats : undefined,
    ageGroup: family ? ("family" as const) : null,
  };
}

function AddMany({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const queryClient = useQueryClient();
  const parties = useParties(eventId);
  const [text, setText] = useState("");
  const [side, setSide] = useState<Side | null>();
  const [offline, setOffline] = useState(false);
  const [locale, setLocale] = useState<Language>("en");
  const guests = useMemo(() => parseGuests(text, parties.data?.map((p) => p.displayName)), [text, parties.data]);
  const ready = guests.filter((g) => !g.problem && !g.onList);
  const problems = guests.filter((g) => g.problem && !g.onList).length;
  const seats = ready.reduce((sum, g) => sum + g.seats, 0);
  const tooMany = ready.length > MAX_BULK;

  const village = useVillageGate(eventId);
  const create = useMutation(
    orpc.parties.createMany.mutationOptions({
      onSuccess: async (saved) => {
        toast.success(`Added ${saved.length} ${saved.length === 1 ? "guest" : "guests"}`, { description: offline ? "Record their answers as they tell you." : "Each has a private link, ready to send." });
        onDone();
        await keepGuests(queryClient, eventId, saved);
      },
      onError: (error, input) => void (village.stopped(error, () => create.mutate(input)) || toast.error("Couldn't add the guests", { description: error.message })),
    }),
  );

  return (
    <DialogContent
      title="Add many guests"
      description="Paste your list, one guest or family per line, with their seats at the end."
      size="md"
      footer={
        <>
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button
            loading={create.isPending}
            disabled={!parties.data || ready.length === 0 || problems > 0 || tooMany}
            onClick={() => create.mutate({ eventId, parties: ready.map((guest) => ({ ...toParty(guest), offline, locale, ...(side === undefined ? {} : { side }) })) })}
          >
            {ready.length > 0 ? `Add ${ready.length} ${ready.length === 1 ? "guest" : "guests"}` : "Add guests"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <Field label="Guests" error={tooMany ? `Add up to ${MAX_BULK} at a time. This list has ${ready.length}.` : undefined}>
          <Textarea autoFocus rows={7} className="min-h-40" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Silva family, 4\nKasun & Dilini\nAunty Nirmala"} />
        </Field>
        {guests.length > 0 ? (
          <section aria-label="Guests to add" className="grid gap-2">
            <p aria-live="polite" className="text-label font-bold">
              {ready.length} {ready.length === 1 ? "guest" : "guests"}, {seats} {seats === 1 ? "seat" : "seats"}
              {problems > 0 ? `. ${problems} to fix` : ""}
            </p>
            <ul className="max-h-64 divide-y divide-border overflow-y-auto border-y border-border">
              {guests.map((g, i) => (
                <li key={i} className="flex items-baseline justify-between gap-4 py-2.5">
                  <span className={g.onList ? "min-w-0 break-words text-text-muted" : "min-w-0 break-words font-medium"}>{g.displayName}</span>
                  <span className={g.problem && !g.onList ? "shrink-0 text-right text-label font-medium text-danger" : "shrink-0 text-right text-label text-text-muted"}>
                    {g.onList ? "Already on your list, skipped" : (g.problem ?? `${g.seats} ${g.seats === 1 ? "seat" : "seats"}`)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <section aria-labelledby="for-all" className="grid gap-5 border-t border-border pt-5">
          <h3 id="for-all" className="font-ceremony text-title leading-tight">
            For everyone on this list
          </h3>
          <SideField eventId={eventId} value={side} onChange={setSide} />
          <InviteFields offline={offline} onOfflineChange={setOffline} locale={locale} onLocaleChange={setLocale} />
        </section>
      </div>
      {village.dialog}
    </DialogContent>
  );
}
