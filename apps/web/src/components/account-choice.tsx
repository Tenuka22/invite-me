import type { AccountType } from "@invite-me/api/invites/account";
import type { PresetId } from "@invite-me/api/invites/card";
import { SegmentedControl } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import type { CSSProperties } from "react";

import { InvitationThumb } from "@/components/invitation-thumb";
import { sampleCard } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";
import { orpc } from "@/utils/orpc";

/** Saves the choice and refetches everything that depends on it. */
export function useChooseAccount() {
  const queryClient = useQueryClient();
  return useMutation(
    orpc.account.choose.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries(),
      onError: (error) => toast.error("Couldn't save that", { description: error.message }),
    }),
  );
}

const CHOICES: { type: AccountType; title: string; line: string; cards: PresetId[] }[] = [
  { type: "bride", title: "Bride", line: "Your own wedding. Ask your groom in to look after it with you.", cards: ["traditional-golden-caller"] },
  { type: "groom", title: "Groom", line: "Your own wedding. Ask your bride in to look after it with you.", cards: ["mayura-raathri"] },
  { type: "planner", title: "Event planner", line: "Weddings for other people. Ask each bride and groom in to theirs.", cards: ["palace-doors", "nelum", "beira-dusk"] },
];

/** The three ways to use the app, each with the cards it would have on its table. */
function AccountTiles() {
  const choose = useChooseAccount();
  const pending = choose.isPending ? choose.variables.type : null;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {CHOICES.map((choice) => (
        <button
          key={choice.type}
          type="button"
          disabled={choose.isPending}
          onClick={() => choose.mutate({ type: choice.type })}
          style={{ "--field": fieldFor(choice.cards.at(-1)!) } as CSSProperties}
          className="on-field group relative grid h-64 content-start overflow-hidden rounded-xl bg-(--field) p-6 text-left shadow-rest outline-offset-4 transition-[box-shadow,translate] duration-(--duration-base) enabled:hover:-translate-y-1 enabled:hover:shadow-raised md:h-96"
        >
          <span className="flex items-center gap-3 font-ceremony text-display leading-none">
            {choice.title}
            {pending === choice.type ? <LoaderCircle className="size-6 animate-spin" aria-hidden /> : null}
          </span>
          <span className="mt-2 max-w-[26ch] text-label font-semibold">{choice.line}</span>
          {/* The cards wait under the edge and rise when pointed at. */}
          <span aria-hidden className="absolute inset-x-0 top-36 flex justify-center transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:-translate-y-4 md:top-44">
            {choice.cards.map((id, i) => (
              <span key={id} className={cn("w-36 md:w-40", i > 0 && "-ml-24")} style={{ rotate: `${(i - (choice.cards.length - 1) / 2) * 9}deg`, translate: `0 ${Math.abs(i - (choice.cards.length - 1) / 2) * 14}px` }}>
                <InvitationThumb card={sampleCard(id)} size="sm" className="w-full" />
              </span>
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Changing it later, from the profile. */
export function AccountSwitch({ value }: { value: AccountType }) {
  const choose = useChooseAccount();
  const shown = choose.isPending ? choose.variables.type : value;
  return (
    <div className="grid gap-3">
      <SegmentedControl aria-label="How you use Invite Me" value={shown} onValueChange={(type) => choose.mutate({ type: type as AccountType })} options={CHOICES.map(({ type, title }) => ({ value: type, label: title }))} />
      <p className="text-label text-text-muted">{CHOICES.find((c) => c.type === shown)!.line}</p>
    </div>
  );
}

/** The first thing a new host is asked. Nothing else opens until they answer. */
export function ChooseAccount() {
  return (
    <div className="grid gap-8">
      <header className="grid gap-3">
        <h1 className="max-w-[18ch] text-balance font-ceremony text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.015em]">Are you the bride or the groom?</h1>
        <p className="max-w-[46ch] text-lead text-text-muted">Planning other people's weddings? Pick event planner. You can change this later in your profile.</p>
      </header>
      <AccountTiles />
    </div>
  );
}
