import { type Card, type PresetId, PRESETS as PRESET_IDS, hostBlock } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { CalendarClock, Check, ChevronRight, HeartHandshake, type LucideIcon, MessageSquareQuote, Palette, Users } from "lucide-react";
import { type ReactNode, useMemo } from "react";

import { HostFields, ListEditor, TextField, WordingFields } from "@/components/card-fields";
import { InvitationCard } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { Button, Dialog, DialogClose, DialogContent, DialogTrigger } from "@invite-me/ui/components";
import { PRESETS, presetFor } from "@/presets";
import { resolveLook } from "@/presets/look";
import { LookPicker } from "@/presets/look-picker";
import { SWATCHES } from "@/presets/thumbs";

type Set = <K extends keyof Card>(key: K, value: Card[K]) => void;

/** One row of the Customize list: icon, title and a one-line summary of the current value. Opens a dialog. */
function CustomizeRow({
  id,
  icon: Icon,
  title,
  summary,
  dialogTitle,
  description,
  size = "md",
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  summary: string;
  dialogTitle?: string;
  description?: string;
  size?: "md" | "lg" | "xl";
  children: ReactNode;
}) {
  return (
    <li id={id} className="scroll-mt-24">
      <Dialog>
        <DialogTrigger
          render={
            <button
              type="button"
              className="group flex min-h-18 w-full items-center gap-4 py-4 text-left"
            />
          }
        >
          <Icon className="size-6 shrink-0" strokeWidth={1.75} aria-hidden />
          <span className="grid min-w-0 flex-1">
            <span className="font-ceremony text-title leading-[0.98] text-text">{title}</span>
            <span className="text-label text-text-muted [overflow-wrap:anywhere]">{summary}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-text-muted transition-transform duration-(--duration-base) group-hover:translate-x-1" aria-hidden />
        </DialogTrigger>
        <DialogContent
          title={dialogTitle ?? title}
          description={description}
          size={size}
          footer={<DialogClose render={<Button variant="primary" />}>Done</DialogClose>}
        >
          {children}
        </DialogContent>
      </Dialog>
    </li>
  );
}

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
const names = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s.'-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : s);

/** The Customize list: everything beyond names, date, venue and rules lives behind these rows. */
export function CustomizeList({ draft, set, patch }: { draft: Card; set: Set; patch: (changes: Partial<Card>) => void }) {
  const preset = presetFor(draft.preset);
  const hosts = hostBlock(draft);
  const lookSummary = useMemo(() => {
    const current = resolveLook(preset.lookOptions, draft.look);
    return preset.lookOptions.map((o) => o.choices.find((c) => c.value === current[o.key])?.label).filter(Boolean).join(", ");
  }, [preset, draft.look]);
  const events = draft.subEvents.filter((e) => e.label.trim());
  const contacts = draft.rsvpContacts.filter((c) => c.name.trim() || c.phone.trim());

  return (
    <ul aria-label="Customize" className="-mt-3 divide-y divide-border border-b border-border">
      <CustomizeRow
        id="hosts"
        icon={HeartHandshake}
        title="Hosts"
        summary={hosts.hosts.length ? hosts.hosts.map(names).join(` ${hosts.connector ? sentence(hosts.connector) : "and"} `) : "No host named"}
        description="Who is inviting. You can leave it out entirely."
      >
        <HostFields card={draft} set={set} />
      </CustomizeRow>

      <CustomizeRow id="wording" icon={MessageSquareQuote} title="Wording" summary={sentence(hosts.request)} description="The lines above the couple's names.">
        <WordingFields card={draft} set={set} />
      </CustomizeRow>

      <CustomizeRow
        id="schedule"
        icon={CalendarClock}
        title="Event schedule"
        summary={events.length ? events.map((e) => [sentence(e.label), e.time].filter(Boolean).join(" ")).join(", ") : "No other events"}
        description="A ceremony before the main event, for example. Optional."
      >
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
      </CustomizeRow>

      <CustomizeRow
        id="greetings"
        icon={Users}
        title="Contacts"
        summary={contacts.length ? `${contacts.length} ${contacts.length === 1 ? "contact" : "contacts"}` : "No contacts"}
        description="Who guests can call with questions. They show in the card's Contact tab."
      >
        <section aria-label="Contacts" className="grid gap-3">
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
        </section>
      </CustomizeRow>

      <CustomizeRow
        id="design"
        icon={Palette}
        title="Design & look"
        summary={[preset.name, lookSummary].filter(Boolean).join(", ")}
        size="xl"
        description="Change the design any time. Your words stay the same."
      >
        <DesignPicker draft={draft} onPick={(id) => patch({ preset: id, look: {} })} />
        {preset.lookOptions.length ? (
          <section aria-label={`Look of ${preset.name}`} className="grid gap-4 border-t border-border pt-6">
            <div className="grid gap-1">
              <h3 className="text-label font-medium">Look of {preset.name}</h3>
              <p className="text-label text-text-muted">Card colour, fonts and decorations.</p>
            </div>
            <div className="grid gap-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:items-start md:gap-8">
              <InvitationCard card={draft} className="mx-auto w-56 md:w-full" />
              <LookPicker options={preset.lookOptions} look={draft.look} onChange={(look) => set("look", look)} swatches={SWATCHES[draft.preset]} />
            </div>
          </section>
        ) : null}
      </CustomizeRow>
    </ul>
  );
}

/** Thumbnails of every design that has letters for the couple's names, drawn with their own words. */
function DesignPicker({ draft, onPick }: { draft: Card; onPick: (id: PresetId) => void }) {
  // A design without the names' letters is not offered; the one already chosen stays, with a note.
  const offered = PRESET_IDS.filter((id) => id === draft.preset || (PRESETS[id].supports?.(draft) ?? true));
  return (
    <ul role="radiogroup" aria-label="Design" className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
      {offered.map((id) => {
        const chosen = draft.preset === id;
        const fits = PRESETS[id].supports?.(draft) ?? true;
        return (
          <li key={id} className="flex">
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
                  "relative block outline-3 outline-offset-3 transition-[outline-color] duration-(--duration-fast)",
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
                <span className="font-ceremony text-title leading-[0.98] text-pretty">{PRESETS[id].name}</span>
                <span className="text-label text-text-muted">{PRESETS[id].blurb}</span>
                {fits ? null : <span className="text-label font-semibold">Not drawn for the letters in these names yet. Pick another design.</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
