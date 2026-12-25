import { isFamily, parseGuests } from "@invite-me/api/invites/parse-guests";
import { claimFirstTable, freeSeats, labelKey } from "@invite-me/api/invites/seating";
import { type InvitedAs, MAX_BULK, MAX_GROUP_SEATS, type Relation, type Side } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { type FormEvent, type RefObject, useMemo, useState } from "react";

import { AgeAvatar, GENDER_LABELS } from "@/components/age-figure";
import { type PersonDraft, PeopleFields, PersonFigure, draftPeople, savedPeople } from "@/components/guest-people";
import { Envelope } from "@/components/envelope";
import { GuestLinkDialog } from "@/components/guest-link-dialog";
import { useGuestShare } from "@/components/guest-share";
import { InviteFields, SideField, useShownSide } from "@/components/invite-fields";
import { ShareChannels } from "@/components/share-channels";
import { ReplyChoices } from "@/components/reply-dialog";
import { toast } from "@invite-me/ui/components/toast";
import { BouncyAccordion } from "@invite-me/ui/beui/bouncy-accordion";
import { Button, Checkbox, Dialog, DialogClose, DialogContent, Field, FilterChips, Input, NumberField, Select, SegmentedControl, Textarea } from "@invite-me/ui/components";
import { keepGuests } from "@/lib/guest-writes";
import { useVillageGate } from "@/components/village-gate";
import { LANGUAGES, type Language, MEMBER_AGE_LABELS, RELATION_LABELS, RELATION_OPTIONS, answerText, peopleCount, useCouple, whoseGuest } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";
import { useTables } from "@/lib/use-tables";
import { cn } from "@invite-me/ui/lib/utils";
import { orpc } from "@/utils/orpc";

const WHO_OPTIONS = [
  { value: "single", label: "One person" },
  { value: "couple", label: "Couple" },
  { value: "group", label: "Family" },
] as const;

type FieldErrors = Partial<Record<"name" | "group" | "label" | "note", string>>;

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

/** Add guests: a dialog (a sheet on phones). Each opening mounts a fresh form, so no field or success state carries over. */
export function AddGuestDialog({ eventId, open, onOpenChange, returnFocus }: { eventId: string; open: boolean; onOpenChange: (open: boolean) => void; returnFocus?: RefObject<HTMLElement | null> }) {
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSession((n) => n + 1);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AddGuests key={session} eventId={eventId} onClose={() => onOpenChange(false)} returnFocus={returnFocus} />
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

/** A family that hasn't said how many is taken to be four, until told otherwise. */
const FAMILY_SEATS = 4;

/** A name and a number of seats, as the server wants them. Nothing here says an age, so none is saved. */
function toParty(displayName: string, seats: number) {
  const family = seats > 2 || isFamily(displayName);
  return {
    displayName,
    invitedAs: family ? ("group" as const) : seats === 2 ? ("couple" as const) : ("single" as const),
    groupSize: family ? seats : undefined,
    ageGroup: family ? ("family" as const) : null,
  };
}

const NO_TABLE = "none";
const AUTO = "auto";

/** One box for one guest or a whole list: every line is somebody, with their seats beside them. */
function AddGuests({ eventId, onClose, returnFocus }: { eventId: string; onClose: () => void; returnFocus?: RefObject<HTMLElement | null> }) {
  const queryClient = useQueryClient();
  const parties = useParties(eventId);
  const [text, setText] = useState("");
  /** Seats changed by hand, by name, so they stay with their guest while the lines around them change. */
  const [picked, setPicked] = useState<Record<string, number>>({});
  /** Table picked by name, as a table id from the plan. */
  const [tableFor, setTableFor] = useState<Record<string, string>>({});
  const tables = useTables(eventId).data ?? [];
  // These stay for the next guest, who is often from the same circle.
  const [side, setSide] = useState<Side | null>();
  const [offline, setOffline] = useState(false);
  const [locale, setLocale] = useState<Language>("en");
  const [options, setOptions] = useState<string | null>(null);
  const [created, setCreated] = useState<PartyView | null>(null);
  const couple = useCouple(eventId);
  const shownSide = useShownSide(eventId, side);

  const guests = useMemo(
    () =>
      parseGuests(text, parties.data?.map((p) => p.displayName)).map((g) => ({
        name: g.displayName,
        onList: g.onList,
        seats: Math.min(MAX_GROUP_SEATS, Math.max(1, picked[g.displayName] ?? (isFamily(g.displayName) && g.seats === 1 ? FAMILY_SEATS : g.seats))),
      })),
    [text, picked, parties.data],
  );
  const ready = guests.filter((g) => !g.onList);
  const seats = ready.reduce((sum, g) => sum + g.seats, 0);
  const tooMany = ready.length > MAX_BULK;

  /** Picked tables go first and stay fixed. "Find a table" lines then take the first table with room, each counting the lines before it. */
  const placement = new Map<string, { label: string } | null>();
  {
    const free = freeSeats(tables, parties.data ?? []);
    const chosen = (name: string) => tableFor[name] !== undefined && tableFor[name] !== AUTO;
    for (const g of ready) {
      if (!chosen(g.name)) continue;
      const table = tableFor[g.name] === NO_TABLE ? null : (tables.find((t) => t.id === tableFor[g.name]) ?? null);
      if (table) free.set(labelKey(table.label), free.get(labelKey(table.label))! - g.seats);
      placement.set(g.name, table);
    }
    for (const g of ready) if (!chosen(g.name)) placement.set(g.name, claimFirstTable(tables, free, g.seats));
  }

  const village = useVillageGate(eventId);
  const create = useMutation(
    orpc.parties.createMany.mutationOptions({
      onSuccess: async (saved) => {
        if (saved.length === 1) {
          setCreated(saved[0]!);
          setText("");
          setPicked({});
        } else {
          toast.success(`Added ${saved.length} guests`, { description: offline ? "Record their answers as they tell you." : "Each has a private link, ready to send." });
          onClose();
        }
        await keepGuests(queryClient, eventId, saved);
      },
      onError: (error, input) => void (village.stopped(error, () => create.mutate(input)) || toast.error("Couldn't add them", { description: error.message })),
    }),
  );

  function onSubmit(event?: FormEvent) {
    event?.preventDefault();
    if (create.isPending || ready.length === 0 || tooMany) return;
    create.mutate({
      eventId,
      parties: ready.map((g) => {
        const seatLabel = placement.get(g.name)?.label;
        return { ...toParty(g.name, g.seats), offline, locale, ...(side === undefined ? {} : { side }), ...(seatLabel ? { seatLabel } : {}) };
      }),
    });
  }

  if (created) return <Added eventId={eventId} party={created} onChange={setCreated} onAddAnother={() => setCreated(null)} returnFocus={returnFocus} />;

  return (
    <DialogContent
      finalFocus={returnFocus}
      size="md"
      title="Add guests"
      footer={
        <Button type="submit" form="add-guests" size="lg" className="w-full" loading={create.isPending} disabled={ready.length === 0 || tooMany}>
          {ready.length === 0 ? "Add" : ready.length === 1 ? `Add ${ready[0]!.name}` : `Add ${ready.length} guests, ${seats} seats`}
        </Button>
      }
    >
      <form id="add-guests" onSubmit={onSubmit} className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <Field label="Who are you inviting?" description="Paste a whole list if you have one, a name on each line." error={tooMany ? `Add up to ${MAX_BULK} at a time. This list has ${ready.length}.` : undefined}>
          <Textarea
            autoFocus
            rows={1}
            className="max-h-48 min-h-13 resize-none py-3 text-lead [field-sizing:content]"
            value={text}
            onChange={(e) => setText(e.target.value)}
            // One name and Enter is the quickest way in. With a list, Enter starts the next line.
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing || e.shiftKey) return;
              if (e.ctrlKey || e.metaKey || (guests.length === 1 && !text.includes("\n"))) onSubmit(e);
            }}
            placeholder="Silva family"
          />
        </Field>

        {guests.length > 0 ? (
          <>
            <ul aria-label="Guests to add" className="grid max-h-72 divide-y divide-border overflow-y-auto">
              {guests.map((g, i) => (
                <li key={`${g.name}-${i}`} className="grid gap-2 py-2">
                  <span className={cn("min-w-0 break-words", g.onList ? "text-text-muted" : "font-semibold")}>
                    {g.name}
                    {g.onList ? <span className="block text-label font-normal">Already on your list</span> : null}
                  </span>
                  {g.onList ? null : (
                    <div className="flex items-center justify-end gap-2">
                      {tables.length > 0 ? (
                        <Select
                          aria-label={`Table for ${g.name}`}
                          value={tableFor[g.name] ?? AUTO}
                          onValueChange={(id) => setTableFor((all) => ({ ...all, [g.name]: id }))}
                          options={[
                            { value: AUTO, label: placement.get(g.name)?.label ?? "No table has room" },
                            { value: NO_TABLE, label: "No table" },
                            // The one already given is the first choice, so it isn't listed twice.
                            ...tables.filter((t) => tableFor[g.name] === t.id || t.label !== placement.get(g.name)?.label).map((t) => ({ value: t.id, label: t.label })),
                          ]}
                          className="min-w-0 flex-1"
                        />
                      ) : null}
                      <NumberField label={`Seats for ${g.name}`} value={g.seats} onValueChange={(n) => setPicked((all) => ({ ...all, [g.name]: n }))} max={MAX_GROUP_SEATS} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <BouncyAccordion
          value={options}
          onValueChange={setOptions}
          classNames={{ description: "text-body leading-normal text-text" }}
          items={[
            {
              id: "invite",
              title: <Row title="Options" says={[whoseGuest(shownSide, couple), offline ? "in person" : "with a link", LANGUAGES.find((l) => l.value === locale)!.label].filter(Boolean).join(", ")} />,
              description: (
                <div className="grid gap-5">
                  <SideField eventId={eventId} value={side} onChange={setSide} />
                  <InviteFields offline={offline} onOfflineChange={setOffline} locale={locale} onLocaleChange={setLocale} />
                </div>
              ),
            },
          ]}
        />
      </form>
      {village.dialog}
    </DialogContent>
  );
}

/** Everything about one guest, for whoever wants to say more than a name and a number. */
function GuestForm({ eventId, party, onSaved }: { eventId: string; party: PartyView; onSaved: (party: PartyView) => void }) {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState(party.displayName);
  const [invitedAs, setInvitedAs] = useState<InvitedAs>(party.invitedAs);
  const [people, setPeople] = useState<PersonDraft[]>(() => draftPeople(party));
  const [groupSize, setGroupSize] = useState(party.invitedAs === "group" ? party.seats : FAMILY_SEATS);
  const [married, setMarried] = useState(party.married ?? false);
  const [relation, setRelation] = useState<Relation | null>(party.relation ?? null);
  const [side, setSide] = useState<Side | null>(party.side);
  const [offline, setOffline] = useState(party.offline ?? false);
  const [locale, setLocale] = useState<Language>(party.locale === "si" ? "si" : "en");
  const [seatLabel, setSeatLabel] = useState(party.seatLabel ?? "");
  const [rules, setRules] = useState(party.rules ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [section, setSection] = useState<string | null>(null);
  const couple = useCouple(eventId);
  const tables = useTables(eventId).data ?? [];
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
    toast.success("Guest saved");
    onSaved(next);
    await keepGuests(queryClient, eventId, [next]);
  }
  function failed(error: Error) {
    const found = fieldErrors(error.message);
    setErrors(found);
    // A field that needs fixing has to be in sight.
    if (found.label || found.note) setSection("table");
    toast.error("Couldn't save the guest", { description: error.message });
  }
  const village = useVillageGate(eventId);
  const update = useMutation(orpc.parties.update.mutationOptions({ onSuccess: saved, onError: (error, input) => void (village.stopped(error, () => update.mutate(input)) || failed(error)) }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (update.isPending) return;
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
      side,
    };
    update.mutate({ ...details, id: party.id });
  }

  return (
    <DialogContent
      size="lg"
      title="Edit guest"
      description="Their private link and reply stay the same."
      footer={
        <>
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button type="submit" form="guest-form" loading={update.isPending}>
            Save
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
          <SegmentedControl aria-label="Who are you inviting" value={invitedAs} onValueChange={(v) => setInvitedAs(v as InvitedAs)} options={WHO_OPTIONS} />
          {invitedAs === "group" ? (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <span className="font-medium">Seats</span>
              <NumberField label="Seats" value={seats} onValueChange={setGroupSize} min={Math.max(1, people.length)} max={MAX_GROUP_SEATS} />
              {errors.group ? <p className="w-full text-label font-medium text-danger">{errors.group}</p> : null}
            </div>
          ) : null}
          {party.confirmedSeats > seats ? (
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
                    {tables.length > 0 ? (
                      <Field label="Table" error={errors.label}>
                        <Select
                          aria-label="Table"
                          value={tables.find((t) => labelKey(t.label) === labelKey(seatLabel))?.id ?? NO_TABLE}
                          onValueChange={(id) => setSeatLabel(tables.find((t) => t.id === id)?.label ?? "")}
                          options={[{ value: NO_TABLE, label: "No table" }, ...tables.map((t) => ({ value: t.id, label: t.label }))]}
                        />
                      </Field>
                    ) : (
                      <Field label="Table" error={errors.label}>
                        <Input placeholder="e.g. Table 4" maxLength={60} value={seatLabel} onChange={(e) => setSeatLabel(e.target.value)} />
                      </Field>
                    )}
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

function Added({ eventId, party, onChange, onAddAnother, returnFocus }: { eventId: string; party: PartyView; onChange: (party: PartyView) => void; onAddAnother: () => void; returnFocus?: RefObject<HTMLElement | null> }) {
  const share = useGuestShare(eventId);
  const card = useQuery(orpc.invitations.get.queryOptions({ input: { id: eventId } })).data?.card;
  const [qr, setQr] = useState<PartyView | null>(null);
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
          <div className="grid justify-items-center gap-6 pt-2">
            {card ? <Envelope card={card} name={party.displayName} className="max-w-64" /> : null}
            <ShareChannels party={party} share={share} onQr={() => setQr(party)} />
            <GuestLinkDialog party={qr} onClose={() => setQr(null)} onCopy={share.copy} />
          </div>
        )}
      </div>
    </DialogContent>
  );
}
