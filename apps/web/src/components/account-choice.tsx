import type { AccountType } from "@invite-me/api/invites/account";
import { Button } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Sheaf } from "@/components/betel";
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

/** The first thing a new host answers: which kind of user they are. Nothing else opens until they do. */
export function ChooseAccount() {
  const choose = useChooseAccount();
  const pending = choose.isPending ? choose.variables.type : null;
  const pick = (type: AccountType) => choose.mutate({ type });
  return (
    <div className="grid gap-8">
      <header className="grid gap-3">
        <h1 className="max-w-[16ch] text-balance font-ceremony text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.88] tracking-[-0.025em]">How will you use Invite Me?</h1>
        <p className="max-w-[46ch] text-lead text-text-muted">You can change this later in your profile.</p>
      </header>
      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="as-couple" className="grid content-between gap-8 bg-young p-6 md:p-10">
          <div className="grid gap-3">
            <h2 id="as-couple" className="font-ceremony text-display leading-none">
              It's my wedding
            </h2>
            <p className="max-w-[40ch] text-body">One invitation, yours. Ask your partner to look after it with you.</p>
          </div>
          <Sheaf counts={{ coming: 2, maybe: 0, declined: 0, waiting: 0 }} label="Two betel leaves" className="mx-auto w-full max-w-[16rem]" />
          <div className="flex flex-wrap gap-2">
            <Button size="lg" loading={pending === "bride"} disabled={choose.isPending} onClick={() => pick("bride")}>
              I'm the bride
            </Button>
            <Button size="lg" loading={pending === "groom"} disabled={choose.isPending} onClick={() => pick("groom")}>
              I'm the groom
            </Button>
          </div>
        </section>
        <section aria-labelledby="as-planner" className="grid content-between gap-8 border-t-[3px] border-text bg-sunken p-6 md:p-10">
          <div className="grid gap-3">
            <h2 id="as-planner" className="font-ceremony text-display leading-none">
              I plan weddings
            </h2>
            <p className="max-w-[40ch] text-body">As many weddings as you look after. You run each one and invite its bride and groom in.</p>
          </div>
          <Sheaf counts={{ coming: 18, maybe: 5, declined: 3, waiting: 6 }} label="A full sheaf of betel leaves" className="mx-auto w-full max-w-sm" />
          <Button size="lg" variant="secondary" className="justify-self-start" loading={pending === "planner"} disabled={choose.isPending} onClick={() => pick("planner")}>
            I'm an event planner
          </Button>
        </section>
      </div>
    </div>
  );
}
