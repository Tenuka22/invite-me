import type { Side } from "@invite-me/api/invites/party";
import { FilterChips, SegmentedControl } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";

import { LANGUAGES, type Language, NOT_SAID, sideOptions, toSide, useCouple } from "@/lib/guest-labels";
import { orpc } from "@/utils/orpc";

const HOW = [
  { value: "link", label: "With a link" },
  { value: "person", label: "In person" },
] as const;

/** Which of the couple this guest belongs to. `undefined` is untouched: a new guest is on the side of whoever adds them. */
export function SideField({ eventId, value, onChange }: { eventId: string; value: Side | null | undefined; onChange: (side: Side | null) => void }) {
  const couple = useCouple(eventId);
  const people = useQuery(orpc.partners.list.queryOptions({ input: { eventId } }));
  if (!couple) return null;
  const shown = value === undefined ? (people.data?.find((p) => p.you)?.side ?? null) : value;
  return (
    <div className="grid gap-2">
      <p className="text-label font-medium">Whose guest?</p>
      <FilterChips aria-label="Whose guest" value={shown === null ? NOT_SAID : String(shown)} onValueChange={(v) => onChange(toSide(v))} options={sideOptions(couple)} />
    </div>
  );
}

/** Whether the guest gets a link or was asked face to face, and the language of their card. */
export function InviteFields({ offline, onOfflineChange, locale, onLocaleChange }: { offline: boolean; onOfflineChange: (offline: boolean) => void; locale: Language; onLocaleChange: (locale: Language) => void }) {
  return (
    <>
      <div className="grid gap-2">
        <p className="text-label font-medium">How are they invited?</p>
        <SegmentedControl aria-label="How are they invited" value={offline ? "person" : "link"} onValueChange={(v) => onOfflineChange(v === "person")} options={HOW} />
        <p className="text-label text-text-muted">{offline ? "Nothing to send. You record the answer when they tell you." : "You send them a private link and they answer on it."}</p>
      </div>
      <div className="grid gap-2">
        <p className="text-label font-medium">Card language</p>
        <SegmentedControl aria-label="Card language" value={locale} onValueChange={(v) => onLocaleChange(v as Language)} options={LANGUAGES} />
        {offline ? null : <p className="text-label text-text-muted">The message you send with the link is in the same language.</p>}
      </div>
    </>
  );
}
