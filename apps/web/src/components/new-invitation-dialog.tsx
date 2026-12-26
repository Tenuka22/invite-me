import { type PresetId, occasionOf, presetsFor } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Search } from "lucide-react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

import { GuidedStart } from "@/components/guided-start";
import { OccasionSwitch } from "@/components/occasion-switch";
import { useAccount } from "@/lib/account";
import { InvitationThumb } from "@/components/invitation-thumb";
import { CATALOGUE, popularDesignsQuery } from "@/lib/popular-designs";
import { PRESETS } from "@/presets";
import type { Look } from "@/presets/look";
import { LookPicker } from "@/presets/look-picker";
import { sampleCard } from "@/presets/sample";
import { SWATCHES } from "@/presets/thumbs";
import { Button, Dialog, DialogContent, EmptyState, SearchField } from "@invite-me/ui/components";

/** The designs are bundled with the app, so listing them needs no request. There is always at least one. */
const IDS = Object.keys(PRESETS) as [PresetId, ...PresetId[]];

/** A design and the colours picked for it. Choosing another design starts from that design's default colours. */
export type DesignPick = { preset: PresetId; look: Look };

/** Where "Use this design" leads: the new-invitation page with the design and colours in the search. */
export function startPath(choice: DesignPick) {
  return `/invitations/new?${new URLSearchParams({ preset: choice.preset, look: JSON.stringify(choice.look) })}`;
}

/** Lower-case text a search matches against: the name, the blurb and every look choice. */
const INDEX = Object.fromEntries(
  IDS.map((id) => {
    const preset = PRESETS[id];
    const looks = preset.lookOptions.flatMap((o) => o.choices.flatMap((c) => [c.value, c.label]));
    return [id, [preset.name, preset.blurb, ...looks].join(" ").toLowerCase()];
  }),
) as Record<PresetId, string>;

/**
 * Every design, most chosen first, drawn with sample content in a searchable grid. Arrow keys move the selection
 * (radio group); Enter or a double click uses the design when `onUse` is given. The colours of the selected design
 * sit under the grid, so they are picked before going on.
 */
export function TemplatePicker({
  value,
  onChange,
  onUse,
  className,
}: {
  value: DesignPick;
  onChange: (next: DesignPick) => void;
  onUse?: (choice: DesignPick) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  // A second wedding needs a planner, so someone who has had theirs starts on birthdays.
  const account = useAccount().data;
  const weddings = account?.canWed !== false;
  const occasion = occasionOf(value);
  useEffect(() => {
    if (!weddings && occasion === "wedding") onChange({ preset: presetsFor("birthday")[0] ?? value.preset, look: {} });
  }, [weddings, occasion]);
  const { order } = useQuery(popularDesignsQuery).data ?? CATALOGUE;
  const cards = useMemo(() => order.map((id) => ({ id, card: sampleCard(id, id === value.preset ? value.look : {}) })), [order, value]);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = order.filter((id) => occasionOf({ preset: id }) === occasion && terms.every((term) => INDEX[id].includes(term)));
  const buttons = useRef(new Map<PresetId, HTMLButtonElement>());
  // The selected design takes the tab stop; with none visible, the first one does.
  const tabStop = visible.includes(value.preset) ? value.preset : visible[0];
  const selected = PRESETS[value.preset];

  function pick(id: PresetId) {
    if (id !== value.preset) onChange({ preset: id, look: {} });
  }

  // Enter and a double click use the design as it is drawn, so the colours come from the current pick.
  function use(id: PresetId) {
    onUse?.({ preset: id, look: id === value.preset ? value.look : {} });
  }

  function step(from: number, delta: number) {
    const next = visible[(from + delta + visible.length) % visible.length];
    if (!next) return;
    pick(next);
    buttons.current.get(next)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, id: PresetId, index: number) {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      step(index, 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      step(index, -1);
    } else if (event.key === "Enter" && onUse) {
      event.preventDefault();
      pick(id);
      use(id);
    }
  }

  return (
    <div className={cn("grid gap-6", className)}>
      {weddings ? <OccasionSwitch value={occasion} onChange={(next) => onChange({ preset: presetsFor(next)[0] ?? value.preset, look: {} })} /> : null}
      <SearchField
        label="Find a design"
        value={query}
        onValueChange={setQuery}
        placeholder="Try a colour, like ivory or teal"
        count={visible.length}
        countText={(n) => (n === 1 ? "1 design" : `${n} designs`)}
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={Search}
          title={`No design matches "${query.trim()}"`}
          description="Try a colour, a word from a design's name, or clear the search to see all of them."
          action={
            <Button variant="secondary" onClick={() => setQuery("")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <div role="radiogroup" aria-label="Design" className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
          {cards
            .filter(({ id }) => visible.includes(id))
            .map(({ id, card }, index) => {
              const chosen = value.preset === id;
              const preset = PRESETS[id];
              return (
                <div key={id} className="grid content-start justify-items-start gap-1">
                  <button
                    ref={(el) => {
                      if (el) buttons.current.set(id, el);
                      else buttons.current.delete(id);
                    }}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    aria-label={preset.name}
                    tabIndex={id === tabStop ? 0 : -1}
                    onClick={() => pick(id)}
                    onDoubleClick={() => use(id)}
                    onKeyDown={(event) => onKeyDown(event, id, index)}
                    className="group grid w-full content-start gap-3 rounded-lg text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
                  >
                    <span
                      className={cn(
                        "relative mx-auto block w-full max-w-[min(100%,calc((100dvh-16rem)*0.5625))] transition-shadow duration-(--duration-fast)",
                        chosen && "ring-[3px] ring-primary ring-offset-4 ring-offset-background",
                      )}
                    >
                      <InvitationThumb card={card} size="lg" className="relative w-full group-hover:ring-border-strong" />
                      {chosen ? (
                        <span aria-hidden className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-overlay">
                          <Check className="size-5" strokeWidth={2} />
                        </span>
                      ) : null}
                    </span>
                    <span className="grid gap-1">
                      <span className="font-ceremony text-title text-text">{preset.name}</span>
                      <span className="text-label text-text-muted">{preset.blurb}</span>
                    </span>
                  </button>
                  <Link to="/designs/$preset" params={{ preset: id }} aria-label={`Preview ${preset.name}`} className="inline-flex min-h-11 items-center text-label font-bold underline">
                    Preview
                  </Link>
                </div>
              );
            })}
        </div>
      )}

      {selected.lookOptions.length > 0 ? (
        <LookPicker
          options={selected.lookOptions}
          look={value.look}
          onChange={(look) => onChange({ preset: value.preset, look })}
          swatches={SWATCHES[value.preset]}
        />
      ) : null}
    </div>
  );
}

/**
 * Starts an invitation: pick a design, then edit its words. Signed-out visitors can browse and
 * preview every design; creating one asks them to sign in.
 */
export function NewInvitationDialog({ open, onOpenChange, signedIn }: { open: boolean; onOpenChange: (open: boolean) => void; signedIn: boolean }) {
  const navigate = useNavigate();
  const [picked, setPicked] = useState<DesignPick>({ preset: IDS[0], look: {} });
  const [chosen, setChosen] = useState<DesignPick | null>(null);

  // Closing drops the questions, so the next open starts on the design list.
  function close(next: boolean) {
    if (!next) setChosen(null);
    onOpenChange(next);
  }

  function use(choice: DesignPick) {
    if (signedIn) {
      setChosen(choice);
      return;
    }
    void navigate({ to: "/login", search: { next: startPath(choice) } });
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        size="xl"
        title="New invitation"
        description={chosen ? "Answer a few questions. You can change every word afterwards." : "Pick a design. You can change every word on it afterwards."}
        footer={
          chosen ? undefined : (
            <>
              <Button variant="ghost" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => use(picked)}>
                {signedIn ? "Use this design" : "Sign in to use this design"}
              </Button>
            </>
          )
        }
      >
        {chosen ? (
          <GuidedStart preset={chosen.preset} look={chosen.look} onCreated={() => close(false)} />
        ) : (
          <TemplatePicker value={picked} onChange={setPicked} onUse={use} />
        )}
      </DialogContent>
    </Dialog>
  );
}
