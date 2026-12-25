import { type Card, PRESETS as PRESET_IDS, type PresetId, hostBlock } from "@invite-me/api/invites/card";
import { DatePicker } from "@invite-me/ui/components/date-picker";
import { Field, Textarea, TimeField } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { CalendarDays, CalendarClock, Check, Heart, HeartHandshake, type LucideIcon, MapPin, MessageSquareQuote, Palette, Phone, StickyNote } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";

import { HostFields, ListEditor, MapsLinkField, TextField, WordingFields } from "@/components/card-fields";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { PRESETS, presetFor } from "@/presets";
import { LookPicker } from "@/presets/look-picker";
import { SWATCHES } from "@/presets/thumbs";

type Set = <K extends keyof Card>(key: K, value: Card[K]) => void;
type Tools = { draft: Card; set: Set; patch: (changes: Partial<Card>) => void; errors: Partial<Record<string, string>> };

export type GroupId = "design" | "names" | "date" | "venue" | "hosts" | "wording" | "events" | "contacts" | "note";

/** One group of options: a plain label, what is set now, and its controls. */
export type CardGroup = {
  id: GroupId;
  label: string;
  icon: LucideIcon;
  hint?: string;
  /** Card fields it edits, so an error can point at its group. */
  fields: readonly (keyof Card)[];
  summary: (card: Card) => string;
  render: (tools: Tools) => ReactNode;
};

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
const names = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s.'-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : s);

export const GROUPS: readonly CardGroup[] = [
  {
    id: "design",
    label: "Design",
    icon: Palette,
    hint: "Your words stay the same in every design.",
    fields: ["preset", "look"],
    summary: (card) => presetFor(card.preset).name,
    render: ({ draft, set, patch }) => {
      const preset = presetFor(draft.preset);
      return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
          <DesignPicker draft={draft} onPick={(id) => patch({ preset: id, look: {} })} />
          {preset.lookOptions.length ? <LookPicker options={preset.lookOptions} look={draft.look} onChange={(look) => set("look", look)} swatches={SWATCHES[draft.preset]} className="border-t border-border pt-5" /> : null}
        </div>
      );
    },
  },
  {
    id: "names",
    label: "Names",
    icon: Heart,
    fields: ["name1", "name2"],
    summary: (card) => (card.name1.trim() && card.name2.trim() ? invitationTitle(card) : "Add both names"),
    render: ({ draft, set, errors }) => (
      <div className="grid gap-5">
        <TextField label="First name" placeholder="e.g. Binuri" value={draft.name1} max={40} error={errors.name1} onChange={(v) => set("name1", v)} />
        <TextField label="Second name" placeholder="e.g. Sameera" value={draft.name2} max={40} error={errors.name2} onChange={(v) => set("name2", v)} />
      </div>
    ),
  },
  {
    id: "date",
    label: "Date",
    icon: CalendarDays,
    fields: ["date", "timeFrom", "timeTo"],
    summary: (card) => (card.date ? [invitationDate(card), card.timeFrom].filter(Boolean).join(", ") : "Choose the day"),
    render: ({ draft, set, errors }) => (
      <div className="grid gap-5">
        <DatePicker label="Date" error={errors.date} value={draft.date} onChange={(v) => set("date", v)} />
        <TimeField label="Starts" value={draft.timeFrom} onChange={(v) => set("timeFrom", v)} />
        <TimeField label="Ends (optional)" placeholder="2.30 PM" value={draft.timeTo} onChange={(v) => set("timeTo", v)} />
      </div>
    ),
  },
  {
    id: "venue",
    label: "Venue",
    icon: MapPin,
    fields: ["venueName", "city", "mapsUrl", "venueGeo"],
    summary: (card) => [card.venueName, card.city].map((v) => names(v.trim())).filter(Boolean).join(", ") || "Add the place",
    render: ({ draft, set, patch }) => (
      <div className="grid gap-5">
        <TextField label="Venue" placeholder="e.g. The Kingsbury" value={draft.venueName} max={80} onChange={(v) => set("venueName", v)} />
        <TextField label="City" placeholder="e.g. Colombo" value={draft.city} max={60} onChange={(v) => set("city", v)} />
        <MapsLinkField url={draft.mapsUrl} geo={draft.venueGeo} onChange={(mapsUrl, venueGeo) => patch({ mapsUrl, venueGeo })} />
      </div>
    ),
  },
  {
    id: "hosts",
    label: "Hosts",
    icon: HeartHandshake,
    hint: "Who is inviting. You can leave it out.",
    fields: ["hostMode", "hostLine1", "connector", "hostLine2"],
    summary: (card) => {
      const { hosts, connector } = hostBlock(card);
      return hosts.length ? hosts.map(names).join(` ${connector ? connector.toLowerCase() : "and"} `) : "No host named";
    },
    render: ({ draft, set }) => <HostFields card={draft} set={set} />,
  },
  {
    id: "wording",
    label: "Wording",
    icon: MessageSquareQuote,
    hint: "The lines around the couple's names.",
    fields: ["requestLine", "occasionLine"],
    summary: (card) => sentence(hostBlock(card).request),
    render: ({ draft, set }) => <WordingFields card={draft} set={set} />,
  },
  {
    id: "events",
    label: "Events",
    icon: CalendarClock,
    hint: "Anything before or after, like the poruwa ceremony.",
    fields: ["subEvents"],
    summary: (card) => {
      const events = card.subEvents.filter((e) => e.label.trim());
      return events.length ? events.map((e) => [sentence(e.label), e.time].filter(Boolean).join(" ")).join(", ") : "No other events";
    },
    render: ({ draft, set }) => (
      <ListEditor
        addLabel="Add an event"
        removeLabel="Remove event"
        max={5}
        items={draft.subEvents}
        empty={{ label: "", time: "" }}
        onChange={(items) => set("subEvents", items)}
        render={(item, update) => (
          <>
            <TextField label="What" placeholder="e.g. Poruwa ceremony" value={item.label} max={60} onChange={(v) => update({ ...item, label: v })} />
            <TextField label="When" placeholder="e.g. 9.00 AM" value={item.time} max={20} onChange={(v) => update({ ...item, time: v })} />
          </>
        )}
      />
    ),
  },
  {
    id: "contacts",
    label: "Contacts",
    icon: Phone,
    hint: "Who guests can call. They find it under the card's details.",
    fields: ["rsvpContacts"],
    summary: (card) => card.rsvpContacts.map((c) => names(c.name.trim())).filter(Boolean).join(", ") || "No contacts",
    render: ({ draft, set }) => (
      <ListEditor
        addLabel="Add a contact"
        removeLabel="Remove contact"
        max={5}
        min={1}
        items={draft.rsvpContacts}
        empty={{ name: "", phone: "" }}
        onChange={(items) => set("rsvpContacts", items)}
        render={(item, update) => (
          <>
            <TextField label="Name" placeholder={draft.name1 ? `e.g. ${sentence(draft.name1)}` : "e.g. Nimal"} value={item.name} max={40} onChange={(v) => update({ ...item, name: v })} />
            <TextField label="Phone" type="tel" inputMode="tel" placeholder="e.g. 077 123 4567" value={item.phone} max={24} onChange={(v) => update({ ...item, phone: v })} />
          </>
        )}
      />
    ),
  },
  {
    id: "note",
    label: "Note",
    icon: StickyNote,
    hint: "Shown to every guest under the card's details.",
    fields: ["rules"],
    summary: (card) => card.rules.trim() || "No note",
    render: ({ draft, set }) => (
      <Field label="Note for every guest" optional>
        <Textarea placeholder="e.g. No whites, please" maxLength={400} value={draft.rules} onChange={(e) => set("rules", e.target.value)} />
      </Field>
    ),
  },
];

/** Thumbnails of every design that has letters for the couple's names, drawn with their own words. */
function DesignPicker({ draft, onPick }: { draft: Card; onPick: (id: PresetId) => void }) {
  // A design without the names' letters is not offered; the one already chosen stays, with a note.
  const shown = useRef<HTMLLIElement>(null);
  // The chosen design is in view when the row opens, wherever it stands in the list.
  useEffect(() => {
    shown.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);
  const offered = PRESET_IDS.filter((id) => id === draft.preset || (PRESETS[id].supports?.(draft) ?? true));
  return (
    <ul role="radiogroup" aria-label="Design" className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-3 pt-1.5 md:mx-0 md:grid md:grid-cols-3 md:gap-y-6 md:overflow-visible md:px-1">
      {offered.map((id) => {
        const chosen = draft.preset === id;
        const fits = PRESETS[id].supports?.(draft) ?? true;
        return (
          <li key={id} ref={chosen ? shown : undefined} className="flex w-24 shrink-0 snap-center scroll-mx-5 md:w-auto">
            <button
              type="button"
              role="radio"
              aria-checked={chosen}
              onClick={() => {
                if (!chosen) onPick(id);
              }}
              className="group flex w-full flex-col items-stretch gap-3 text-left"
            >
              <span
                aria-hidden
                className={cn(
                  "relative block rounded-[2px] outline-2 outline-offset-4 transition-[outline-color] duration-(--duration-fast)",
                  chosen ? "outline-text" : "outline-transparent group-hover:outline-border-strong",
                )}
              >
                <InvitationThumb card={{ ...draft, preset: id, look: chosen ? draft.look : {} }} className="w-full" />
                {chosen ? (
                  <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-surface-raised">
                    <Check className="size-3.5" />
                  </span>
                ) : null}
              </span>
              <span className="flex flex-1 flex-col gap-1">
                <span className="text-pretty text-label font-semibold leading-tight">{PRESETS[id].name}</span>
                {fits ? null : <span className="text-label font-semibold">Not drawn for the letters in these names yet. Pick another design.</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
