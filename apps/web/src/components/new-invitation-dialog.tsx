import type { PresetId } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Search } from "lucide-react";
import { type KeyboardEvent, useMemo, useRef, useState } from "react";

import { InvitationThumb } from "@/components/invitation-thumb";
import { CATALOGUE, popularDesignsQuery } from "@/lib/popular-designs";
import { PRESETS } from "@/presets";
import { SWATCHES } from "@/presets/thumbs";
import { sampleCard } from "@/presets/sample";
import { track } from "@/lib/analytics";
import { orpc } from "@/utils/orpc";
import { Button, Dialog, DialogContent, EmptyState, SearchField } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";

/** The designs are bundled with the app, so listing them needs no request. */
const IDS = Object.keys(PRESETS) as PresetId[];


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
 * (radio group); Enter or a double click uses the design when `onUse` is given.
 */
export function TemplatePicker({
  value,
  onChange,
  onUse,
  className,
}: {
  value: PresetId | null;
  onChange: (id: PresetId) => void;
  onUse?: (id: PresetId) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const { order } = useQuery(popularDesignsQuery).data ?? CATALOGUE;
  const cards = useMemo(() => order.map((id) => ({ id, card: sampleCard(id) })), [order]);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = order.filter((id) => terms.every((term) => INDEX[id].includes(term)));
  const buttons = useRef(new Map<PresetId, HTMLButtonElement>());
  // The selected design takes the tab stop; with none visible, the first one does.
  const tabStop = value && visible.includes(value) ? value : visible[0];

  function step(from: number, delta: number) {
    const next = visible[(from + delta + visible.length) % visible.length];
    if (!next) return;
    onChange(next);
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
      onChange(id);
      onUse(id);
    }
  }

  return (
    <div className={cn("grid gap-6", className)}>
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
        <div role="radiogroup" aria-label="Design" className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-5">
          {cards
            .filter(({ id }) => visible.includes(id))
            .map(({ id, card }, index) => {
              const chosen = value === id;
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
                  onClick={() => onChange(id)}
                  onDoubleClick={() => onUse?.(id)}
                  onKeyDown={(event) => onKeyDown(event, id, index)}
                  className="group grid w-full content-start gap-3 rounded-lg text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
                >
                  <span
                    className={cn(
                      "relative mx-auto block w-full max-w-[max(9rem,min(100%,calc((100dvh-24rem)*0.5625)))] transition-shadow duration-(--duration-fast)",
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
                    <span className="mt-1 flex flex-wrap gap-3" aria-hidden>
                      {preset.lookOptions.flatMap((option) =>
                        option.choices.map((choice) => {
                          const colours = SWATCHES[id][choice.value];
                          if (!colours) return null;
                          return (
                            <span key={`${option.key}-${choice.value}`} title={choice.label} className="flex items-center gap-1">
                              {colours.map((colour) => (
                                <span key={colour} className="size-3.5 rounded-full ring-1 ring-border-strong" style={{ backgroundColor: colour }} />
                              ))}
                            </span>
                          );
                        }),
                      )}
                    </span>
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
    </div>
  );
}

/**
 * Starts an invitation: pick a design, then edit its words. Signed-out visitors can browse and
 * preview every design; creating one asks them to sign in.
 */
export function NewInvitationDialog({ open, onOpenChange, signedIn }: { open: boolean; onOpenChange: (open: boolean) => void; signedIn: boolean }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<PresetId | null>(IDS[0] ?? null);
  const create = useMutation(
    orpc.invitations.create.mutationOptions({
      onSuccess: async (inv) => {
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
        onOpenChange(false);
        track("invitation_created", { preset: picked });
        toast.success("Invitation created");
        await navigate({ to: "/invitations/$id/edit", params: { id: inv.id } });
      },
      onError: (error) => toast.error("Could not create the invitation", { description: error.message }),
    }),
  );

  function use(id: PresetId) {
    // A second tap while the first is on its way must not make a second invitation.
    if (create.isPending) return;
    if (signedIn) {
      create.mutate({ preset: id });
      return;
    }
    void navigate({ to: "/login", search: { next: `/invitations/new?preset=${id}` } });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="xl"
        title="New invitation"
        description="Pick a design. You can change every word on it afterwards."
        footer={
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="primary" loading={create.isPending} disabled={!picked} onClick={() => picked && use(picked)}>
              {signedIn ? "Use this design" : "Sign in to use this design"}
            </Button>
          </>
        }
      >
        <TemplatePicker value={picked} onChange={setPicked} onUse={use} />
      </DialogContent>
    </Dialog>
  );
}
