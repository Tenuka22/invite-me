import { isFamily, parseGuests } from "@invite-me/api/invites/parse-guests";
import type { PartyView } from "@invite-me/api/invites/store";
import { Button, Input } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Send } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";

import { toParty } from "@/components/add-many-dialog";
import { Leaf } from "@/components/betel";
import { useVillageGate } from "@/components/village-gate";
import { LANGUAGES, type Language, seatCount } from "@/lib/guest-labels";
import { keepGuests } from "@/lib/guest-writes";
import { orpc } from "@/utils/orpc";

/** Leaves shown before the "more" button; the full form goes further. */
const LEAVES = 8;
const FAMILY_SEATS = 4;

/**
 * Add a family without leaving the list: type a name, tap a leaf for the last seat, press Add. The seats follow
 * the name until a leaf is tapped ("Kasun & Dilini" is two, "Silva family 5" is five).
 */
export function QuickAdd({ eventId, onSend, onMore, bare = false }: { /** On a sheet that is already there. */ bare?: boolean; eventId: string; onSend: (party: PartyView) => void; /** Opens the full form with the name typed so far. */ onMore: (name: string) => void }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [locale, setLocale] = useState<Language>("en");
  const [added, setAdded] = useState<PartyView | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const seatsLabel = useId();
  const village = useVillageGate(eventId);

  const read = parseGuests(text.replace(/[\r\n]+/g, " "))[0];
  // A family that hasn't said how many gets the usual four, shown as leaves the host can change.
  const guessed = read ? (read.problem && isFamily(read.displayName) && read.seats === 1 ? FAMILY_SEATS : read.seats) : 1;
  const seats = picked ?? Math.min(Math.max(guessed, 1), 50);

  const create = useMutation(
    orpc.parties.create.mutationOptions({
      onSuccess: async (party) => {
        setAdded(party);
        setText("");
        setPicked(null);
        input.current?.focus();
        await keepGuests(queryClient, eventId, [party]);
      },
      onError: (error, sent) => void (village.stopped(error, () => create.mutate(sent)) || toast.error("Couldn't add them", { description: error.message, action: { label: "Try again", onClick: () => create.mutate(sent) } })),
    }),
  );

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!read) return input.current?.focus();
    create.mutate({ eventId, ...toParty({ displayName: read.displayName, seats }), locale });
  }

  return (
    <section aria-label="Add a family" className={bare ? "w-full" : "rounded-xl bg-surface p-4 shadow-rest md:p-5"}>
      <form onSubmit={onSubmit} className="grid gap-4">
        <div className="flex gap-3">
          <Input ref={input} aria-label="Family or guest name" placeholder="Silva family" autoComplete="off" enterKeyHint="done" maxLength={90} value={text} onValueChange={(v) => { setText(v); if (added) setAdded(null); }} className="min-w-0 flex-1" />
          <Button type="submit" size="lg" className="h-12 px-5" loading={create.isPending} icon={<Plus className="size-5" aria-hidden />}>
            Add
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div role="radiogroup" aria-labelledby={seatsLabel} className="flex items-center">
            {Array.from({ length: LEAVES }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" role="radio" aria-checked={seats === n} aria-label={seatCount(n)} onClick={() => setPicked(n)} className="grid h-11 w-8 place-items-center rounded-sm transition-transform duration-(--duration-fast) active:scale-90 min-[400px]:w-9">
                <span key={String(n <= seats)} className="leaf-pop block">
                  <Leaf state={n <= seats ? "coming" : "waiting"} className="h-9 w-8 text-border-strong" />
                </span>
              </button>
            ))}
            <span id={seatsLabel} className="ml-2 whitespace-nowrap text-label font-semibold tabular-nums">
              {seatCount(seats)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <div role="radiogroup" aria-label="Card language" className="flex">
              {LANGUAGES.map((l) => (
                <button key={l.value} type="button" role="radio" aria-checked={locale === l.value} onClick={() => setLocale(l.value)} className={cn("min-h-11 rounded-md px-3 text-label font-semibold", locale === l.value ? "bg-primary-soft text-text" : "text-text-muted hover:text-text")}>
                  {l.label}
                </button>
              ))}
            </div>
            <Button variant="ghost" className="px-3 text-text-muted" onClick={() => {
                onMore(text.trim());
                setText("");
              }}>
              More details
            </Button>
          </div>
        </div>
      </form>
      <div aria-live="polite">
        {added ? (
          <p className="mt-4 flex items-center gap-3 border-t border-border pt-4 transition-[opacity,translate] duration-(--duration-slow) starting:-translate-y-2 starting:opacity-0">
            <Check className="size-5 shrink-0 text-success" aria-hidden />
            <span className="min-w-0 flex-1 break-words">
              <b className="font-semibold">{added.displayName}</b> is on the list, {seatCount(added.seats)}.
            </span>
            <Button variant="accent" icon={<Send className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => { onSend(added); setAdded(null); }}>
              Send
            </Button>
          </p>
        ) : null}
      </div>
      {village.dialog}
    </section>
  );
}
