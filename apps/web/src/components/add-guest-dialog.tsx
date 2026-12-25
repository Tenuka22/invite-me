import type { InvitedAs, Relation, Side } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Share2, UserPlus } from "lucide-react";
import { type FormEvent, type RefObject, useState } from "react";

import { AgeAvatar } from "@/components/age-figure";
import { type PersonDraft, PeopleFields, PersonFigure, draftPeople, savedPeople } from "@/components/guest-people";
import { canNativeShare, guestLink, useGuestShare, whatsappUrl } from "@/components/guest-share";
import { InviteFields, SideField } from "@/components/invite-fields";
import { ReplyChoices } from "@/components/reply-dialog";
import { toast } from "@invite-me/ui/components/toast";
import { Button, Checkbox, Collapsible, Dialog, DialogClose, DialogContent, Field, FilterChips, Input, SegmentedControl, buttonStyles } from "@invite-me/ui/components";
import { keepGuests } from "@/lib/guest-writes";
import { useVillageGate } from "@/components/village-gate";
import { type Language, NOT_SAID, RELATION_OPTIONS, answerText } from "@/lib/guest-labels";
import { orpc } from "@/utils/orpc";

const WHO_OPTIONS = [
  { value: "single", label: "One person" },
  { value: "couple", label: "Couple" },
  { value: "group", label: "Family or group" },
] as const;

type FieldErrors = Partial<Record<"name" | "group" | "label" | "note", string>>;

/** Server messages name the field they are about; show them next to it. */
function fieldErrors(message: string): FieldErrors {
  if (/group|people/i.test(message)) return { group: message };
  if (/label/i.test(message)) return { label: message };
  if (/rules|note/i.test(message)) return { note: message };
  if (/name/i.test(message)) return { name: message };
  return {};
}

/** Add a guest: a dialog (a sheet on phones). Each opening mounts a fresh form, so no field or success state carries over. */
export function AddGuestDialog({
  eventId,
  open,
  onOpenChange,
  returnFocus,
  name,
}: {
  eventId: string;
  /** A name already typed elsewhere. */
  name?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSession((n) => n + 1);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AddGuestContent key={session} eventId={eventId} name={name} returnFocus={returnFocus} />
    </Dialog>
  );
}

/** Change a guest. Their private link and reply stay as they are. */
export function EditGuestDialog({ eventId, party, onClose }: { eventId: string; party: PartyView | null; onClose: () => void }) {
  return (
    <Dialog open={party !== null} onOpenChange={(open) => !open && onClose()}>
      {party ? <GuestForm key={party.id} eventId={eventId} party={party} onSaved={onClose} /> : null}
    </Dialog>
  );
}

function AddGuestContent({ eventId, name, returnFocus }: { eventId: string; name?: string; returnFocus: RefObject<HTMLElement | null> }) {
  const [created, setCreated] = useState<PartyView | null>(null);
  /** The last guest added. The next one is often from the same circle, so it starts with the same answers. */
  const [last, setLast] = useState<PartyView>();
  if (created) {
    return (
      <Added
        eventId={eventId}
        party={created}
        onChange={setCreated}
        onAddAnother={() => {
          setLast(created);
          setCreated(null);
        }}
        returnFocus={returnFocus}
      />
    );
  }
  return <GuestForm eventId={eventId} name={last ? undefined : name} like={last} onSaved={setCreated} returnFocus={returnFocus} />;
}

/** The guest's details: empty for a new guest, filled in when `party` is being edited. Only the name is needed. */
function GuestForm({ eventId, party, name, like, onSaved, returnFocus }: { eventId: string; party?: PartyView; name?: string; like?: PartyView; onSaved: (party: PartyView) => void; returnFocus?: RefObject<HTMLElement | null> }) {
  const queryClient = useQueryClient();
  const start = party ?? like;
  const [displayName, setDisplayName] = useState(party?.displayName ?? name ?? "");
  const [invitedAs, setInvitedAs] = useState<InvitedAs>(party?.invitedAs ?? "single");
  const [people, setPeople] = useState<PersonDraft[]>(() => draftPeople(party));
  const [groupSize, setGroupSize] = useState(party?.invitedAs === "group" ? party.seats : 3);
  const [married, setMarried] = useState(party?.married ?? false);
  const [relation, setRelation] = useState<Relation | null>(start?.relation ?? null);
  const [side, setSide] = useState<Side | null | undefined>(start?.side);
  const [offline, setOffline] = useState(start?.offline ?? false);
  const [locale, setLocale] = useState<Language>(start?.locale === "si" ? "si" : "en");
  const [seatLabel, setSeatLabel] = useState(party?.seatLabel ?? "");
  const [rules, setRules] = useState(party?.rules ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});

  // Adding more people than there are seats adds the seats.
  const seats = invitedAs === "single" ? 1 : invitedAs === "couple" ? 2 : Math.max(groupSize, people.length);
  const { members, ageGroup, gender } = savedPeople(people, invitedAs, displayName, seats, party);

  async function saved(next: PartyView) {
    toast.success(party ? "Guest saved" : "Guest added");
    onSaved(next);
    await keepGuests(queryClient, eventId, [next]);
  }
  function failed(error: Error) {
    setErrors(fieldErrors(error.message));
    toast.error(party ? "Couldn't save the guest" : "Couldn't add the guest", { description: error.message });
  }
  const village = useVillageGate(eventId);
  const create = useMutation(orpc.parties.create.mutationOptions({ onSuccess: saved, onError: (error, input) => void (village.stopped(error, () => create.mutate(input)) || failed(error)) }));
  const update = useMutation(orpc.parties.update.mutationOptions({ onSuccess: saved, onError: (error, input) => void (village.stopped(error, () => update.mutate(input)) || failed(error)) }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    // Enter pressed twice must not add the guest twice.
    if (create.isPending || update.isPending) return;
    if (!displayName.trim()) {
      setErrors({ name: "Enter the guest's name." });
      return;
    }
    setErrors({});
    const details = {
      displayName: displayName.trim(),
      invitedAs,
      ageGroup,
      gender,
      groupSize: invitedAs === "group" ? seats : undefined,
      seatLabel: seatLabel.trim() || null,
      rules: rules.trim() || null,
      relation,
      married: invitedAs !== "single" && married,
      members,
      offline,
      locale,
      // Left out, the server keeps the saved side, or puts a new guest on the side of whoever adds them.
      ...(side === undefined ? {} : { side }),
    };
    if (party) update.mutate({ ...details, id: party.id });
    else create.mutate({ ...details, eventId });
  }

  return (
    <DialogContent
      finalFocus={returnFocus}
      size="lg"
      title={party ? "Edit guest" : "Add a guest"}
      description={party ? "Their private link and reply stay the same." : "Only the name is needed. The rest helps with seating and food, and can wait."}
      footer={
        <>
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button type="submit" form="guest-form" loading={create.isPending || update.isPending}>
            {party ? "Save" : "Add guest"}
          </Button>
        </>
      }
    >
      <form id="guest-form" onSubmit={onSubmit} noValidate className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <div className="flex items-end gap-3">
          {invitedAs === "single" ? (
            <PersonFigure age={members[0]?.age ?? null} gender={gender} name={displayName} className="size-12" />
          ) : (
            <AgeAvatar group={invitedAs === "group" ? "family" : (ageGroup ?? "adult")} name={displayName} gender={gender} couple={invitedAs === "couple"} />
          )}
          <Field label="Name" error={errors.name} className="min-w-0 flex-1">
            <Input
              placeholder={invitedAs === "single" ? "e.g. Nimal Perera" : invitedAs === "couple" ? "e.g. Kasun & Dilini" : "e.g. Silva family"}
              autoComplete="off"
              maxLength={80}
              autoFocus
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
            />
          </Field>
        </div>

        <div className="grid gap-2">
          <p className="text-label font-medium">Who are you inviting?</p>
          <SegmentedControl aria-label="Who are you inviting" value={invitedAs} onValueChange={(v) => setInvitedAs(v as InvitedAs)} options={WHO_OPTIONS} />
          {invitedAs === "single" ? null : <Checkbox checked={married} onCheckedChange={setMarried} label={invitedAs === "couple" ? "They are married" : "A married couple heads this family"} />}
          {party && party.confirmedSeats > seats ? (
            <p className="text-label font-medium">
              They said {party.confirmedSeats} are coming. Saving lowers that to {seats}, so tell them.
            </p>
          ) : null}
        </div>

        <PeopleFields drafts={people} onChange={setPeople} invitedAs={invitedAs} displayName={displayName} seats={seats} onSeatsChange={setGroupSize} error={errors.group} />

        <div className="grid gap-6 border-t border-border pt-5">
          <div className="grid gap-2">
            <p className="text-label font-medium">How do you know them?</p>
            <FilterChips aria-label="How do you know them" value={relation ?? NOT_SAID} onValueChange={(v) => setRelation(v === NOT_SAID ? null : (v as Relation))} options={RELATION_OPTIONS} />
          </div>
          <SideField eventId={eventId} value={side} onChange={setSide} />
        </div>

        <div className="grid gap-6 border-t border-border pt-5">
          <InviteFields offline={offline} onOfflineChange={setOffline} locale={locale} onLocaleChange={setLocale} />
        </div>

        <Collapsible label="Table and note" defaultOpen={Boolean(party?.seatLabel || party?.rules)} className="border-t border-border pt-3 [&>div]:-mx-1 [&>div]:px-1 [&>div]:pb-1">
          <Field label="Table" optional error={errors.label}>
            <Input placeholder="e.g. Table 4" maxLength={60} value={seatLabel} onChange={(e) => setSeatLabel(e.target.value)} />
          </Field>
          <Field label="Note for this guest" optional description="Shown on their invitation." error={errors.note}>
            <Input placeholder="e.g. No whites" maxLength={400} value={rules} onChange={(e) => setRules(e.target.value)} />
          </Field>
        </Collapsible>
      </form>
      {village.dialog}
    </DialogContent>
  );
}

function Added({ eventId, party, onChange, onAddAnother, returnFocus }: { eventId: string; party: PartyView; onChange: (party: PartyView) => void; onAddAnother: () => void; returnFocus: RefObject<HTMLElement | null> }) {
  const { copy, share } = useGuestShare(eventId);
  const link = guestLink(party);
  return (
    <DialogContent
      finalFocus={returnFocus}
      title="Guest added"
      footer={
        <>
          <DialogClose render={<Button variant="secondary" />}>Done</DialogClose>
          <Button icon={<UserPlus className="size-5" aria-hidden />} onClick={onAddAnother}>
            Add another
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <p className="flex items-center gap-2 font-medium text-success">
          <Check className="size-5 shrink-0" aria-hidden />
          <span className="min-w-0">{party.offline ? `${party.displayName} is on your list, invited in person.` : `${party.displayName} now has a private link.`}</span>
        </p>
        {party.offline ? (
          <section aria-labelledby="have-answered" className="grid gap-2">
            <h3 id="have-answered" className="text-label font-medium">
              {party.rsvp === "pending" ? "Did they already tell you if they're coming?" : `Recorded: ${answerText(party)}`}
            </h3>
            <ReplyChoices eventId={eventId} party={party} onSaved={onChange} />
          </section>
        ) : (
          <>
            <p className="break-all rounded-md border border-border bg-surface-raised px-4 py-3 text-label text-text-muted">{link}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={<Copy className="size-5" aria-hidden />} onClick={() => copy(party)}>
                Copy link
              </Button>
              {canNativeShare() ? (
                <Button variant="secondary" icon={<Share2 className="size-5" aria-hidden />} onClick={() => share(party)}>
                  Share
                </Button>
              ) : (
                <a href={whatsappUrl(party, link)} target="_blank" rel="noopener" className={buttonStyles({ variant: "secondary" })}>
                  <Share2 className="size-5" aria-hidden /> Share on WhatsApp
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </DialogContent>
  );
}
