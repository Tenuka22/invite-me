import { isFamily, parseGuests } from "@invite-me/api/invites/parse-guests";
import { type InvitedAs, MAX_GROUP_SEATS, type Relation, type Side } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Share2, UserPlus } from "lucide-react";
import { type FormEvent, type RefObject, useState } from "react";

import { AgeAvatar, GENDER_LABELS } from "@/components/age-figure";
import { type PersonDraft, PeopleFields, PersonFigure, draftPeople, savedPeople } from "@/components/guest-people";
import { canNativeShare, guestLink, useGuestShare, whatsappUrl } from "@/components/guest-share";
import { InviteFields, SideField, useShownSide } from "@/components/invite-fields";
import { ReplyChoices } from "@/components/reply-dialog";
import { toast } from "@invite-me/ui/components/toast";
import { BouncyAccordion } from "@invite-me/ui/beui/bouncy-accordion";
import { Button, Checkbox, Dialog, DialogClose, DialogContent, Field, FilterChips, Input, NumberField, SegmentedControl, buttonStyles } from "@invite-me/ui/components";
import { keepGuests } from "@/lib/guest-writes";
import { useVillageGate } from "@/components/village-gate";
import { LANGUAGES, type Language, MEMBER_AGE_LABELS, RELATION_LABELS, RELATION_OPTIONS, answerText, peopleCount, useCouple, whoseGuest } from "@/lib/guest-labels";
import { orpc } from "@/utils/orpc";

const WHO_OPTIONS = [
  { value: "single", label: "One person" },
  { value: "couple", label: "Couple" },
  { value: "group", label: "Family" },
] as const;

type FieldErrors = Partial<Record<"name" | "group" | "label" | "note", string>>;

/** What a name says about who it is: "Silva family" is a family of four until told otherwise, "Kasun & Dilini" a couple. */
function readName(name: string): { kind: InvitedAs; seats: number } {
  const read = parseGuests(name)[0];
  if (!read) return { kind: "single", seats: 4 };
  if (isFamily(read.displayName) || read.seats > 2) return { kind: "group", seats: read.seats > 1 ? read.seats : 4 };
  return { kind: read.seats === 2 ? "couple" : "single", seats: 4 };
}

/** Server messages name the field they are about; show them next to it. */
function fieldErrors(message: string): FieldErrors {
  if (/group|people/i.test(message)) return { group: message };
  if (/label|table/i.test(message)) return { label: message };
  if (/rules|note/i.test(message)) return { note: message };
  if (/name/i.test(message)) return { name: message };
  return {};
}

/** One row of the "more" list: what it is about, and what it says so far. */
function Row({ title, says }: { title: string; says: string }) {
  return (
    <span className="flex items-baseline justify-between gap-4">
      <span className="shrink-0">{title}</span>
      <span className="min-w-0 truncate text-label font-normal text-text-muted">{says}</span>
    </span>
  );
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
  /** Follows the name until the host picks. */
  const [pickedAs, setPickedAs] = useState<InvitedAs | null>(party?.invitedAs ?? null);
  const named = readName(displayName);
  const invitedAs = pickedAs ?? named.kind;
  const [people, setPeople] = useState<PersonDraft[]>(() => draftPeople(party));
  const [pickedSize, setPickedSize] = useState<number | null>(party?.invitedAs === "group" ? party.seats : null);
  const groupSize = Math.min(pickedSize ?? named.seats, MAX_GROUP_SEATS);
  const [married, setMarried] = useState(party?.married ?? false);
  const [relation, setRelation] = useState<Relation | null>(start?.relation ?? null);
  const [side, setSide] = useState<Side | null | undefined>(start?.side);
  const [offline, setOffline] = useState(start?.offline ?? false);
  const [locale, setLocale] = useState<Language>(start?.locale === "si" ? "si" : "en");
  const [seatLabel, setSeatLabel] = useState(party?.seatLabel ?? "");
  const [rules, setRules] = useState(party?.rules ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [section, setSection] = useState<string | null>(null);
  const couple = useCouple(eventId);
  const shownSide = useShownSide(eventId, side);

  // Adding more people than there are seats adds the seats.
  const seats = invitedAs === "single" ? 1 : invitedAs === "couple" ? 2 : Math.max(groupSize, people.length);
  const { members, ageGroup, gender } = savedPeople(people, invitedAs, displayName, seats, party);

  const known = members.filter((m) => m.name || m.age || m.gender).length;
  const peopleSay =
    invitedAs === "single"
      ? [members[0]?.age ? MEMBER_AGE_LABELS[members[0].age] : null, gender ? GENDER_LABELS[gender] : null].filter(Boolean).join(", ")
      : [known > 0 ? peopleCount(known) : null, married ? "married" : null].filter(Boolean).join(", ");

  async function saved(next: PartyView) {
    if (party) toast.success("Guest saved");
    onSaved(next);
    await keepGuests(queryClient, eventId, [next]);
  }
  function failed(error: Error) {
    const found = fieldErrors(error.message);
    setErrors(found);
    // A field that needs fixing has to be in sight.
    if (found.label || found.note) setSection("table");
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
      // "Silva family 5" is the Silva family with five seats.
      displayName: (!party && parseGuests(displayName)[0]?.displayName) || displayName.trim(),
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
      description={party ? "Their private link and reply stay the same." : "Only the name is needed."}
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

        <div className="grid gap-4">
          <SegmentedControl aria-label="Who are you inviting" value={invitedAs} onValueChange={(v) => setPickedAs(v as InvitedAs)} options={WHO_OPTIONS} />
          {invitedAs === "group" ? (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <span className="font-medium">Seats</span>
              <NumberField label="Seats" value={seats} onValueChange={setPickedSize} min={Math.max(1, people.length)} max={MAX_GROUP_SEATS} />
              {errors.group ? <p className="w-full text-label font-medium text-danger">{errors.group}</p> : null}
            </div>
          ) : null}
          {party && party.confirmedSeats > seats ? (
            <p className="text-label font-medium">
              They said {party.confirmedSeats} are coming. Saving lowers that to {seats}, so tell them.
            </p>
          ) : null}
        </div>

        <section aria-labelledby="more-about" className="grid gap-3">
          <h3 id="more-about" className="text-label font-medium text-text-muted">
            If you like
          </h3>
          <BouncyAccordion
            value={section}
            onValueChange={setSection}
            classNames={{ description: "text-body leading-normal text-text" }}
            items={[
              {
                id: "people",
                title: <Row title={invitedAs === "single" ? "Age and gender" : "Who they are"} says={peopleSay} />,
                description: (
                  <div className="grid gap-3">
                    <PeopleFields drafts={people} onChange={setPeople} invitedAs={invitedAs} displayName={displayName} seats={seats} />
                    {invitedAs === "single" ? null : <Checkbox checked={married} onCheckedChange={setMarried} label={invitedAs === "couple" ? "They are married" : "A married couple heads this family"} />}
                  </div>
                ),
              },
              {
                id: "relation",
                title: <Row title="How you know them" says={[relation ? RELATION_LABELS[relation] : null, whoseGuest(shownSide, couple)].filter(Boolean).join(", ")} />,
                description: (
                  <div className="grid gap-5">
                    <FilterChips optional aria-label="How do you know them" value={relation ?? ""} onValueChange={(v) => setRelation((v as Relation) || null)} options={RELATION_OPTIONS} />
                    <SideField eventId={eventId} value={side} onChange={setSide} />
                  </div>
                ),
              },
              {
                id: "invite",
                title: <Row title="Their invitation" says={`${offline ? "In person" : "With a link"}, ${LANGUAGES.find((l) => l.value === locale)!.label}`} />,
                description: (
                  <div className="grid gap-5">
                    <InviteFields offline={offline} onOfflineChange={setOffline} locale={locale} onLocaleChange={setLocale} />
                  </div>
                ),
              },
              {
                id: "table",
                title: <Row title="Table and note" says={[seatLabel.trim(), rules.trim()].filter(Boolean).join(", ")} />,
                description: (
                  <div className="grid gap-4">
                    <Field label="Table" error={errors.label}>
                      <Input placeholder="e.g. Table 4" maxLength={60} value={seatLabel} onChange={(e) => setSeatLabel(e.target.value)} />
                    </Field>
                    <Field label="Note for this guest" description="Shown on their invitation." error={errors.note}>
                      <Input placeholder="e.g. No whites" maxLength={400} value={rules} onChange={(e) => setRules(e.target.value)} />
                    </Field>
                  </div>
                ),
              },
            ]}
          />
        </section>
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
      size="lg"
      title={`${party.displayName} ${party.seats > 1 ? "are" : "is"} on the list`}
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
        {party.offline ? (
          <section aria-labelledby="have-answered" className="grid gap-2">
            <h3 id="have-answered" className="text-label font-medium">
              {party.rsvp === "pending" ? "Did they already tell you if they're coming?" : `Recorded: ${answerText(party)}`}
            </h3>
            <ReplyChoices eventId={eventId} party={party} onSaved={onChange} />
          </section>
        ) : (
          <>
            <p className="text-text-muted">Send them their private link now, or later from the guest list.</p>
            <div className="flex flex-wrap gap-2">
              {canNativeShare() ? (
                <Button variant="accent" icon={<Share2 className="size-5" aria-hidden />} onClick={() => share(party)}>
                  Share
                </Button>
              ) : (
                <a href={whatsappUrl(party, link)} target="_blank" rel="noopener" className={buttonStyles({ variant: "accent" })}>
                  <Share2 className="size-5" aria-hidden /> Share on WhatsApp
                </a>
              )}
              <Button variant="secondary" icon={<Copy className="size-5" aria-hidden />} onClick={() => copy(party)}>
                Copy link
              </Button>
            </div>
          </>
        )}
      </div>
    </DialogContent>
  );
}
