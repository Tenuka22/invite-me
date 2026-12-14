import type { PresetId } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useMemo, useState } from "react";

import { InvitationCard } from "@/components/invitation-card";
import { toast } from "@invite-me/ui/components/toast";
import { Button, Dialog, DialogContent } from "@invite-me/ui/components";
import { PRESETS } from "@/presets";
import { SAMPLE_PARTY, sampleCard } from "@/presets/sample";
import { orpc } from "@/utils/orpc";

/** The designs are bundled with the app, so listing them needs no request. */
const IDS = Object.keys(PRESETS) as PresetId[];


/** Large previews of every design, drawn with sample content. Pick one. On phones, one at a time, swipe to the next. */
export function TemplatePicker({ value, onChange, className }: { value: PresetId | null; onChange: (id: PresetId) => void; className?: string }) {
  const cards = useMemo(() => IDS.map((id) => ({ id, card: sampleCard(id) })), []);
  return (
    <ul
      role="radiogroup"
      aria-label="Design"
      className={cn("-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:p-0 lg:grid-cols-4", className)}
    >
      {cards.map(({ id, card }) => {
        const chosen = value === id;
        return (
          <li key={id} className="w-[78%] shrink-0 snap-center sm:w-auto">
            <button
              type="button"
              role="radio"
              aria-checked={chosen}
              onClick={() => onChange(id)}
              className={cn(
                "relative grid h-full w-full gap-3 rounded-xl border-2 bg-surface-raised p-3 text-left transition-colors duration-(--duration-fast)",
                chosen ? "border-primary bg-primary-soft" : "border-border hover:border-border-strong",
              )}
            >
              <InvitationCard card={card} party={SAMPLE_PARTY} className="rounded-lg" label={`${PRESETS[id].name} preview`} />
              {chosen ? (
                <span aria-hidden className="absolute right-5 top-5 grid size-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-overlay">
                  <Check className="size-5" />
                </span>
              ) : null}
              <span className="grid gap-0.5 px-1 pb-1">
                <span className="font-semibold">{PRESETS[id].name}</span>
                <span className="text-label text-text-muted">{PRESETS[id].blurb}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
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
        toast.success("Invitation created");
        await navigate({ to: "/invitations/$id/edit", params: { id: inv.id } });
      },
      onError: (error) => toast.error("Could not create the invitation", { description: error.message }),
    }),
  );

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
            <Button
              variant="primary"
              loading={create.isPending}
              disabled={!picked}
              onClick={() => (signedIn ? picked && create.mutate({ preset: picked }) : void navigate({ to: "/login", search: { next: `/invitations/new?preset=${picked}` } }))}
            >
              {signedIn ? "Use this design" : "Sign in to use this design"}
            </Button>
          </>
        }
      >
        <TemplatePicker value={picked} onChange={setPicked} />
      </DialogContent>
    </Dialog>
  );
}
