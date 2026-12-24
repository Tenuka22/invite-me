import { Button } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { HeartHandshake, UserPlus } from "lucide-react";

import { PersonAvatar } from "@/components/person-avatar";
import { useAccount } from "@/lib/account";
import { placeLabels } from "@/lib/guest-labels";
import { orpc } from "@/utils/orpc";

/** Who runs this wedding with you, up front, with the way to ask the others in. */
export function TogetherPanel({ eventId, onInvite }: { eventId: string; onInvite: () => void }) {
  const people = useQuery(orpc.partners.list.queryOptions({ input: { eventId } }));
  const planner = useAccount().data?.type === "planner";
  if (!people.data) return null;
  const owner = people.data.some((p) => p.you && p.role === "owner");
  const places = placeLabels(people.data);
  const free = 4 - places.size;
  const line =
    people.data.length === 1
      ? planner
        ? "Ask the bride and groom in, so they can check the card and see who is coming."
        : "Ask your bride or groom in. You'll all see the card, the guests and every reply."
      : "Everyone here sees the card, the guests and every reply.";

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
              <span className="font-medium opacity-80">{places.get(p.userId) ?? (p.role === "owner" ? "Owner" : "Partner")}</span>
            </span>
          </li>
        ))}
      </ul>
      <Button variant="secondary" size="lg" className="bg-young text-[#12392a]" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={onInvite}>
        {!owner ? "See who's in" : free > 0 ? "Invite bride or groom" : "Manage access"}
      </Button>
    </section>
  );
}
