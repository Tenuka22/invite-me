import { CONNECTORS, type Card, HOST_MODES, type HostMode, OCCASION_PHRASES, REQUEST_PHRASES, SECOND_VENUE_KEYS, secondVenue, VENUE_DETAIL_KEYS, type VenueDetailKey, occasionOf, BIRTHDAY_REQUEST_PHRASES, BIRTHDAY_OCCASION_PHRASES } from "@invite-me/api/invites/card";
import { useMutation } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";

import { isGoogleMapsUrl } from "@invite-me/api/invites/maps";
import { Button, Field, Input, Select } from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";

/** A visible label, optional hint and inline error around one text input. */
export function TextField({
  label,
  value,
  max,
  onChange,
  type,
  placeholder,
  description,
  error,
  optional,
  inputMode,
  autoFocus,
}: {
  label: string;
  value: string;
  max?: number;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  description?: string;
  error?: string;
  optional?: boolean;
  inputMode?: "text" | "tel" | "url" | "numeric";
  autoFocus?: boolean;
}) {
  return (
    <Field label={label} description={description} error={error} optional={optional}>
      <Input
        type={type}
        inputMode={inputMode}
        autoFocus={autoFocus}
        placeholder={placeholder}
        maxLength={max}
        value={value}
        onValueChange={onChange}
      />
    </Field>
  );
}

const VENUE_EXTRA: Record<VenueDetailKey, { label: string; placeholder: string; max: number }> = {
  hall: { label: "Hall", placeholder: "e.g. Ballroom A", max: 80 },
  address: { label: "Address", placeholder: "e.g. 12 Galle Road, Colombo 3", max: 160 },
  parking: { label: "Parking", placeholder: "e.g. Free parking at the front", max: 160 },
  directions: { label: "Directions", placeholder: "e.g. Turn left after the bridge", max: 300 },
  dressCode: { label: "Dress code", placeholder: "e.g. Formal, or traditional", max: 80 },
  venuePhone: { label: "Phone", placeholder: "e.g. 011 234 5678", max: 24 },
};

/**
 * Optional venue details: the host adds only the ones they need. A detail stays visible once added, even while blank.
 * The second venue (a church before the reception, say) gets its own block, with its own directions link.
 */
export function VenueExtras({ draft, set }: { draft: Card; set: <K extends keyof Card>(key: K, value: Card[K]) => void }) {
  const [added, setAdded] = useState<VenueDetailKey[]>([]);
  const [fresh, setFresh] = useState<VenueDetailKey | null>(null);
  const [secondAdded, setSecondAdded] = useState(false);
  const shown = VENUE_DETAIL_KEYS.filter((key) => added.includes(key) || draft[key] !== "");
  const hidden = VENUE_DETAIL_KEYS.filter((key) => !shown.includes(key));
  const hasSecond = secondVenue(draft) !== null || secondAdded;
  const venue2Map = draft.venue2MapsUrl.trim();
  const venue2MapsError = venue2Map && !isGoogleMapsUrl(venue2Map) ? "Use a Google Maps link, or leave this blank" : undefined;

  function add(key: VenueDetailKey) {
    setAdded([...added, key]);
    setFresh(key);
  }

  function remove(key: VenueDetailKey) {
    set(key, "");
    setAdded(added.filter((k) => k !== key));
  }

  function removeSecond() {
    for (const key of SECOND_VENUE_KEYS) set(key, "");
    setSecondAdded(false);
  }

  return (
    <div className="grid gap-5">
      {shown.map((key) => (
        <div key={key} className="grid gap-2">
          <TextField
            label={VENUE_EXTRA[key].label}
            placeholder={VENUE_EXTRA[key].placeholder}
            value={draft[key]}
            max={VENUE_EXTRA[key].max}
            onChange={(v) => set(key, v)}
            autoFocus={fresh === key}
          />
          <Button variant="ghost" size="compact" className="justify-self-start" icon={<Trash2 className="size-4" aria-hidden />} aria-label={`Remove ${VENUE_EXTRA[key].label.toLowerCase()}`} onClick={() => remove(key)}>
            Remove
          </Button>
        </div>
      ))}
      {hasSecond ? (
        <div className="grid gap-5 border-t border-border pt-5">
          <p className="text-label text-text-muted">Second venue</p>
          <TextField label="Venue name" placeholder="e.g. St. Mary's Church" value={draft.venue2Name} max={80} onChange={(v) => set("venue2Name", v)} />
          <TextField label="City" placeholder="e.g. Negombo" value={draft.venue2City} max={60} onChange={(v) => set("venue2City", v)} />
          <TextField label="Time" placeholder="e.g. 2.00 PM" value={draft.venue2Time} max={40} onChange={(v) => set("venue2Time", v)} />
          <TextField
            label="Maps link"
            placeholder="Paste a Google Maps link"
            value={draft.venue2MapsUrl}
            max={500}
            optional
            error={venue2MapsError}
            onChange={(v) => set("venue2MapsUrl", v)}
          />
          <Button variant="ghost" size="compact" className="justify-self-start" icon={<Trash2 className="size-4" aria-hidden />} aria-label="Remove second venue" onClick={removeSecond}>
            Remove
          </Button>
        </div>
      ) : null}
      {hidden.length > 0 || !hasSecond ? (
        <div className="grid gap-2">
          <p className="text-label text-text-muted">Add more</p>
          <div className="flex flex-wrap gap-2">
            {hidden.map((key) => (
              <Button key={key} variant="secondary" size="compact" icon={<Plus className="size-4" aria-hidden />} onClick={() => add(key)}>
                {VENUE_EXTRA[key].label}
              </Button>
            ))}
            {hasSecond ? null : (
              <Button variant="secondary" size="compact" icon={<Plus className="size-4" aria-hidden />} onClick={() => setSecondAdded(true)}>
                Second venue
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export const HOST_CHOICES: Record<HostMode, { label: string; hint: string }> = {
  parents: { label: "Both parents", hint: "One line for the parents, like Mr. & Mrs. Perera" },
  parent: { label: "One parent", hint: "A single parent, like Mrs. Perera" },
  families: { label: "Two families", hint: "Both sides named, like the bride's and groom's parents" },
  host: { label: "A host or family", hint: "Someone else is inviting, like The Perera Family" },
  none: { label: "No host", hint: "The card opens with the couple's names" },
};

const HOST_OPTIONS = HOST_MODES.map((m) => ({ value: m, label: HOST_CHOICES[m].label, description: HOST_CHOICES[m].hint }));

const HOST_ROLE: Record<Exclude<HostMode, "none" | "families">, { label: string; placeholder: string }> = {
  parents: { label: "Parents", placeholder: "e.g. Mr. & Mrs. Perera" },
  parent: { label: "Parent", placeholder: "e.g. Mrs. Perera" },
  host: { label: "Host or family", placeholder: "e.g. The Perera Family" },
};

/** Who is inviting: pick the shape in a Select, then fill the lines it needs, named by role. */
export function HostFields({ card, set }: { card: Card; set: <K extends keyof Card>(key: K, value: Card[K]) => void }) {
  const mode = card.hostMode;
  // A birthday has no bride's and groom's parents to name.
  const birthday = occasionOf(card) === "birthday";
  const hint = birthday && mode === "none" ? "The card opens with the name" : HOST_CHOICES[mode].hint;
  const options = birthday ? HOST_OPTIONS.filter((o) => o.value !== "families").map((o) => (o.value === "none" ? { ...o, description: "The card opens with the name" } : o)) : HOST_OPTIONS;
  return (
    <div className="grid gap-5">
      <Field label="Who is inviting?" description={hint}>
        <Select value={mode} onValueChange={(v) => set("hostMode", v as HostMode)} options={options} aria-label="Who is inviting" />
      </Field>

      {mode === "none" ? null : mode === "families" ? (
        <>
          <TextField label="Bride's parents" placeholder="e.g. Mr. & Mrs. Perera" value={card.hostLine1} max={80} onChange={(v) => set("hostLine1", v)} />
          <Field label="Joined by">
            <Select
              value={card.connector || "__none"}
              onValueChange={(v) => set("connector", v === "__none" ? "" : v)}
              options={[{ value: "__none", label: "Nothing" }, ...CONNECTORS.map((c) => ({ value: c, label: sentence(c) }))]}
              aria-label="Joining word"
            />
          </Field>
          <TextField label="Groom's parents" placeholder="e.g. Mr. & Mrs. Silva" value={card.hostLine2} max={80} onChange={(v) => set("hostLine2", v)} />
        </>
      ) : (
        <TextField
          label={HOST_ROLE[mode].label}
          placeholder={HOST_ROLE[mode].placeholder}
          value={card.hostLine1}
          max={80}
          onChange={(v) => set("hostLine1", v)}
        />
      )}
    </div>
  );
}

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** The two wording lines of the card. */
export function WordingFields({ card, set }: { card: Card; set: <K extends keyof Card>(key: K, value: Card[K]) => void }) {
  const birthday = occasionOf(card) === "birthday";
  return (
    <div className="grid gap-5">
      <Choice label="The invitation" value={card.requestLine} options={[...(birthday ? BIRTHDAY_REQUEST_PHRASES : REQUEST_PHRASES)]} onChange={(v) => set("requestLine", v)} />
      <Choice label="The occasion" value={card.occasionLine} options={[...(birthday ? BIRTHDAY_OCCASION_PHRASES : OCCASION_PHRASES)]} onChange={(v) => set("occasionLine", v)} max={160} />
    </div>
  );
}

const AUTO = "__auto";
const CUSTOM = "__custom";

/** Pick ready-made wording, leave it on automatic, or write your own. */
function Choice({ value, options, onChange, label, max = 120 }: { value: string; options: string[]; onChange: (value: string) => void; label: string; max?: number }) {
  const matches = options.includes(value);
  const [custom, setCustom] = useState(Boolean(value) && !matches);
  const current = custom ? CUSTOM : value === "" ? AUTO : matches ? value : CUSTOM;
  return (
    <div className="grid gap-3">
      <Field label={label} description={current === AUTO ? "Automatic picks wording that fits your host choice." : undefined}>
        <Select
          aria-label={label}
          value={current}
          options={[
            { value: AUTO, label: "Automatic" },
            ...options.map((o) => ({ value: o, label: sentence(o) })),
            { value: CUSTOM, label: "Write my own" },
          ]}
          onValueChange={(v) => {
            if (v === AUTO) {
              setCustom(false);
              onChange("");
            } else if (v === CUSTOM) {
              setCustom(true);
            } else {
              setCustom(false);
              onChange(v);
            }
          }}
        />
      </Field>
      {current === CUSTOM ? <TextField label="Your wording" value={value} max={max} onChange={onChange} /> : null}
    </div>
  );
}

/** Paste a Google Maps link; the server reads the coordinates so guests see a map. */
export function MapsLinkField({ url, geo, onChange }: { url: string; geo: Card["venueGeo"]; onChange: (url: string, geo: Card["venueGeo"]) => void }) {
  const [text, setText] = useState(url);
  const resolve = useMutation(
    orpc.invitations.resolveMaps.mutationOptions({
      onSuccess: (point, vars) => onChange(vars.url, point),
      onError: () => onChange(text.trim(), null),
    }),
  );
  function commit() {
    const next = text.trim();
    if (next === url && geo) return;
    if (!next) return onChange("", null);
    resolve.mutate({ url: next });
  }
  const error = resolve.isError ? resolve.error.message : undefined;
  return (
    <Field
      label="Google Maps link"
      optional
      error={error}
      description={
        resolve.isPending
          ? "Finding the place…"
          : geo && text.trim() === url
            ? "Map pinned. Guests can open it in Google Maps."
            : "In Google Maps, open the venue, tap Share, then Copy link, and paste it here."
      }
    >
      <Input
        type="url"
        inputMode="url"
        placeholder="e.g. https://maps.app.goo.gl/…"
        maxLength={500}
        value={text}
        onValueChange={setText}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
      />
    </Field>
  );
}

/** A short list the host can grow, shown as rows with one remove button each. */
export function ListEditor<T>({
  addLabel,
  removeLabel = "Remove",
  max,
  min = 0,
  items,
  empty,
  onChange,
  render,
}: {
  addLabel: string;
  removeLabel?: string;
  max: number;
  min?: number;
  items: T[];
  empty: T;
  onChange: (items: T[]) => void;
  render: (item: T, update: (next: T) => void, index: number) => ReactNode;
}) {
  return (
    <div className="grid gap-3">
      {items.map((item, i) => (
        <div key={i} className="grid gap-3 rounded-lg border border-border bg-surface p-4">
          {render(item, (next) => onChange(items.map((x, j) => (j === i ? next : x))), i)}
          {items.length > min ? (
            <Button variant="ghost" icon={<Trash2 className="size-5" aria-hidden />} className="justify-self-start" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              {removeLabel}
            </Button>
          ) : null}
        </div>
      ))}
      {items.length < max ? (
        <Button variant="secondary" icon={<Plus className="size-5" aria-hidden />} className="justify-self-start" onClick={() => onChange([...items, empty])}>
          {addLabel}
        </Button>
      ) : null}
    </div>
  );
}

