import { AGE_GROUPS, type AgeGroup, MAX_GROUP_SEATS } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Share2, UserPlus } from "lucide-react";
import { type FormEvent, type RefObject, useState } from "react";

import { AGE_LABELS, GENDER_LABELS, AgeFigure } from "@/components/age-figure";
import { canNativeShare, guestLink, useGuestShare, whatsappUrl } from "@/components/guest-share";
import { toast } from "@invite-me/ui/components/toast";
import {
  Button,
  Collapsible,
  Dialog,
  DialogClose,
  DialogContent,
  Field,
  Input,
  NumberField,
  RadioGroup,
  SegmentedControl,
  buttonStyles,
} from "@invite-me/ui/components";
import { guessGender, type Gender } from "@/lib/guess-gender";
import { orpc } from "@/utils/orpc";

type InvitedAs = "single" | "couple" | "group";

const SEAT_OPTIONS = [
  { value: "single", label: "One person" },
  { value: "couple", label: "Couple" },
  { value: "group", label: "Group" },
] as const;

type FieldErrors = Partial<Record<"name" | "group" | "label" | "note", string>>;

/** Server messages name the field they are about; show them next to it. */
function fieldErrors(message: string): FieldErrors {
  if (/group/i.test(message)) return { group: message };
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
}: {
  eventId: string;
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
      <AddGuestContent key={session} eventId={eventId} returnFocus={returnFocus} />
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

function AddGuestContent({ eventId, returnFocus }: { eventId: string; returnFocus: RefObject<HTMLElement | null> }) {
  const [created, setCreated] = useState<PartyView | null>(null);
  if (created) return <Added eventId={eventId} party={created} onAddAnother={() => setCreated(null)} returnFocus={returnFocus} />;
  return <GuestForm eventId={eventId} onSaved={setCreated} returnFocus={returnFocus} />;
}

/** The guest's details: empty for a new guest, filled in when `party` is being edited. */
function GuestForm({ eventId, party, onSaved, returnFocus }: { eventId: string; party?: PartyView; onSaved: (party: PartyView) => void; returnFocus?: RefObject<HTMLElement | null> }) {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState(party?.displayName ?? "");
  const [invitedAs, setInvitedAs] = useState<InvitedAs>(party?.invitedAs ?? "single");
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(party?.ageGroup ?? "adult");
  /** Null follows the name's suggestion; a pick from the host wins over it. */
  const [gender, setGender] = useState<Gender | null>(party?.gender ?? null);
  const [groupSize, setGroupSize] = useState(party?.invitedAs === "group" ? party.seats : 3);
  const [seatLabel, setSeatLabel] = useState(party?.seatLabel ?? "");
  const [rules, setRules] = useState(party?.rules ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const suggestedGender = guessGender(displayName);
  const figure = gender ?? suggestedGender;

  const seats = invitedAs === "single" ? 1 : invitedAs === "couple" ? 2 : groupSize;

  async function saved(next: PartyView) {
    toast.success(party ? "Guest saved" : "Guest added");
    onSaved(next);
    await queryClient.invalidateQueries({ queryKey: orpc.parties.list.queryKey({ input: { eventId } }) });
  }
  function failed(error: Error) {
    setErrors(fieldErrors(error.message));
    toast.error(party ? "Couldn't save the guest" : "Couldn't add the guest", { description: error.message });
  }
  const create = useMutation(orpc.parties.create.mutationOptions({ onSuccess: saved, onError: failed }));
  const update = useMutation(orpc.parties.update.mutationOptions({ onSuccess: saved, onError: failed }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) {
      setErrors({ name: "Enter the guest's name." });
      return;
    }
    setErrors({});
    const details = {
      displayName: displayName.trim(),
      invitedAs,
      ageGroup,
      gender: ageGroup === "family" ? null : figure,
      groupSize: invitedAs === "group" ? groupSize : undefined,
      seatLabel: seatLabel.trim() || null,
      rules: rules.trim() || null,
    };
    if (party) update.mutate({ ...details, id: party.id });
    else create.mutate({ ...details, eventId, locale: "en" });
  }

  return (
    <DialogContent
      finalFocus={returnFocus}
      size="md"
      title={party ? "Edit guest" : "Add a guest"}
      description={party ? "Their private link and reply stay the same." : "Each family or person gets their own private link."}
      footer={
        <>
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button type="submit" form="guest-form" loading={create.isPending || update.isPending}>
            {party ? "Save" : "Add guest"}
          </Button>
        </>
      }
    >
      <form id="guest-form" onSubmit={onSubmit} noValidate className="grid gap-5">
        <div className="flex items-end gap-3">
          <AgeFigure group={ageGroup} name={displayName} gender={figure} className="size-12 shrink-0 rounded-full bg-primary-soft" />
          <Field label="Name" error={errors.name} className="min-w-0 flex-1">
          <Input
            placeholder="e.g. Nimal Perera"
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
          <p className="text-label font-medium" id="seats-label">
            Invited as
          </p>
          <SegmentedControl aria-label="Invited as" value={invitedAs} onValueChange={(v) => setInvitedAs(v as InvitedAs)} options={SEAT_OPTIONS} />
          {invitedAs === "group" ? (
            <div className="flex flex-wrap items-center gap-3">
              <NumberField label="Seats" value={groupSize} onValueChange={setGroupSize} min={1} max={MAX_GROUP_SEATS} />
              <span className="text-label text-text-muted">seats for this group</span>
              {errors.group ? <p className="w-full text-label font-medium text-danger">{errors.group}</p> : null}
            </div>
          ) : (
            <p className="text-label text-text-muted">{invitedAs === "single" ? "1 seat" : "2 seats"}</p>
          )}
          {party && party.confirmedSeats > seats ? (
            <p className="text-label font-medium">
              They said {party.confirmedSeats} are coming. Saving lowers that to {seats}, so tell them.
            </p>
          ) : null}
        </div>

        <div className="grid gap-2">
          <p className="text-label font-medium" id="who-label">
            Who are they?
          </p>
          <RadioGroup
            aria-labelledby="who-label"
            value={ageGroup}
            onValueChange={(v) => setAgeGroup(v as AgeGroup)}
            tiles
            options={AGE_GROUPS.map((group) => ({
              value: group,
              label: AGE_LABELS[group],
              leading: <AgeFigure group={group} name={displayName} gender={figure} className="size-9 shrink-0 sm:size-10" />,
            }))}
          />
          <p className="text-label text-text-muted">Their avatar on your list. Elders get larger text on their card.</p>
        </div>

        {ageGroup === "family" ? null : (
          <Field
            label="Avatar"
            description={gender ? undefined : suggestedGender ? `Guessed from the name: ${GENDER_LABELS[suggestedGender].toLowerCase()}.` : "Add a name and we'll guess it, or pick one."}
          >
            <SegmentedControl
              aria-label="Figure"
              value={gender ?? "auto"}
              onValueChange={(v) => setGender(v === "auto" ? null : (v as Gender))}
              options={[
                { value: "auto", label: "From name" },
                { value: "female", label: GENDER_LABELS.female },
                { value: "male", label: GENDER_LABELS.male },
              ]}
            />
          </Field>
        )}

        <Collapsible label="More options" defaultOpen={Boolean(party?.seatLabel || party?.rules)}>
          <Field label="Seat label" optional error={errors.label}>
            <Input placeholder="e.g. Table 4" maxLength={60} value={seatLabel} onChange={(e) => setSeatLabel(e.target.value)} />
          </Field>
          <Field label="Note for this guest" optional description="Shown on their invitation." error={errors.note}>
            <Input placeholder="e.g. No whites" maxLength={400} value={rules} onChange={(e) => setRules(e.target.value)} />
          </Field>
        </Collapsible>
      </form>
    </DialogContent>
  );
}

function Added({ eventId, party, onAddAnother, returnFocus }: { eventId: string; party: PartyView; onAddAnother: () => void; returnFocus: RefObject<HTMLElement | null> }) {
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
          <span className="min-w-0">{party.displayName} now has a private link.</span>
        </p>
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
      </div>
    </DialogContent>
  );
}
