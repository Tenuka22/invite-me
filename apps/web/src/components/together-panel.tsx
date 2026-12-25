import { Button } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";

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
    <section aria-labelledby="together" className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border py-5">
      <div className="min-w-0 flex-1 basis-56">
        <h2 id="together" className="text-body font-semibold">
          Manage it together
        </h2>
        <p className="mt-0.5 text-label text-text-muted">{line}</p>
      </div>
      <ul className="order-first flex -space-x-2">
        {people.data.map((p) => (
          <li key={p.userId} title={`${p.you ? "You" : p.name || p.email}, ${places.get(p.userId) ?? (p.role === "owner" ? "Owner" : "Partner")}`}>
            <PersonAvatar name={p.name || p.email} size={40} />
            <span className="sr-only">
              {p.you ? "You" : p.name || p.email}, {places.get(p.userId) ?? (p.role === "owner" ? "Owner" : "Partner")}
            </span>
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={onInvite}>
        {!owner ? "See who's in" : free > 0 ? "Invite bride or groom" : "Manage access"}
      </Button>
    </section>
  );
}
