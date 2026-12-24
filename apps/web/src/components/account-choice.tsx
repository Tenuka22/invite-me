import type { AccountType } from "@invite-me/api/invites/account";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, LoaderCircle } from "lucide-react";

import { type LeafCounts, Sheaf } from "@/components/betel";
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

const NONE: LeafCounts = { coming: 0, maybe: 0, declined: 0, waiting: 0 };

const CHOICES: { type: AccountType; title: string; line: string; leaves: LeafCounts; field: string }[] = [
  { type: "bride", title: "Bride", line: "One wedding, yours. Ask your groom to look after it with you.", leaves: { ...NONE, coming: 7 }, field: "bg-young" },
  { type: "groom", title: "Groom", line: "One wedding, yours. Ask your bride to look after it with you.", leaves: { ...NONE, coming: 7 }, field: "bg-sunken" },
  { type: "planner", title: "Event planner", line: "Many weddings. You run each one and invite its bride and groom.", leaves: { coming: 18, maybe: 5, declined: 3, waiting: 6 }, field: "bg-sunken" },
];

/** The three ways to use the app, as large tiles. The one picked turns betel green. */
export function AccountTiles({ value = null }: { value?: AccountType | null }) {
  const choose = useChooseAccount();
  const pending = choose.isPending ? choose.variables.type : null;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {CHOICES.map((choice) => {
        const on = value === choice.type;
        return (
          <button
            key={choice.type}
            type="button"
            aria-pressed={on}
            disabled={choose.isPending}
            onClick={() => !on && choose.mutate({ type: choice.type })}
            className={cn(
              "group grid content-between gap-6 p-6 text-left outline-offset-4 transition-transform duration-(--duration-fast) enabled:hover:-translate-y-1 md:p-8",
              on ? "bg-text text-background" : choice.field,
            )}
          >
            <span className="flex items-start justify-between gap-3">
              <span className="font-ceremony text-display leading-none">{choice.title}</span>
              <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full border-2 border-current", on && "bg-young text-[#12392a]")}>
                {pending === choice.type ? <LoaderCircle className="size-5 animate-spin" /> : on ? <Check className="size-5" strokeWidth={3} /> : null}
              </span>
            </span>
            <span aria-hidden className="flex h-28 items-end justify-center md:h-36">
              <Sheaf counts={choice.leaves} label="" className="w-full max-w-[14rem]" />
            </span>
            <span className="text-body font-semibold">{choice.line}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The first thing a new host is asked. Nothing else opens until they answer. */
export function ChooseAccount() {
  return (
    <div className="grid gap-8">
      <header className="grid gap-3">
        <h1 className="max-w-[18ch] text-balance font-ceremony text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.88] tracking-[-0.025em]">Are you the bride or the groom?</h1>
        <p className="max-w-[46ch] text-lead text-text-muted">Planning other people's weddings? Pick event planner. You can change this later in your profile.</p>
      </header>
      <AccountTiles />
    </div>
  );
}
