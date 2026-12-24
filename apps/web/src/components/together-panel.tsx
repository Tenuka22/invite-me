import { Button } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { HeartHandshake, UserPlus } from "lucide-react";

import { PersonAvatar } from "@/components/person-avatar";
import { useAccount } from "@/lib/account";
import { orpc } from "@/utils/orpc";

/** Who runs this wedding with you, up front, with the way to ask the others in. */
export function TogetherPanel({ eventId, onInvite }: { eventId: string; onInvite: () => void }) {
  const people = useQuery(orpc.partners.list.queryOptions({ input: { eventId } }));
  const planner = useAccount().data?.type === "planner";
  if (!people.data) return null;
  const owner = people.data.some((p) => p.you && p.role === "owner");
  const others = people.data.filter((p) => !p.you);
  const missing = planner ? 2 - people.data.filter((p) => p.role === "partner").length : 1 - others.length;
  const line = planner
    ? missing > 0
      ? "Ask the bride and groom in, so they can check the card and see who is coming."
      : "The bride and groom can see the card, the guests and every reply."
    : others.length > 0
      ? "You both see the card, the guests and every reply."
      : "Ask your partner in. You'll both see the card, the guests and every reply.";

  return (
    <section aria-labelledby="together" className="flex flex-wrap items-center gap-x-8 gap-y-5 bg-text px-5 py-6 text-background md:px-10">
      <HeartHandshake className="size-10 shrink-0" strokeWidth={1.5} aria-hidden />
      <div className="min-w-0 flex-1 basis-72">
        <h2 id="together" className="font-ceremony text-display leading-none">
          Manage it together
        </h2>
        <p className="mt-2 text-body">{line}</p>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2">
        {people.data.map((p) => (
          <li key={p.userId} className="flex items-center gap-2">
            <PersonAvatar name={p.name || p.email} size={44} />
            <span className="grid text-label font-bold">
              {p.you ? "You" : p.name || p.email}
              <span className="font-medium opacity-80">{p.side === 1 ? "Bride" : p.side === 2 ? "Groom" : p.role === "owner" ? "Owner" : "Partner"}</span>
            </span>
          </li>
        ))}
      </ul>
      <Button variant="secondary" size="lg" className="bg-young text-[#12392a]" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onInvite}>
        {!owner ? "See who's in" : missing > 0 ? (planner ? "Invite bride or groom" : "Invite your partner") : "Manage access"}
      </Button>
    </section>
  );
}
