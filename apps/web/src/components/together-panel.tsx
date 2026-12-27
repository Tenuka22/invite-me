import type { Person, Place } from "@invite-me/api/invites/partners";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import { PersonAvatar } from "@/components/person-avatar";
import { TogetherSkeleton } from "@/components/skeletons";
import { seated, useOccasion } from "@/lib/guest-labels";
import { cn } from "@invite-me/ui/lib/utils";
import { orpc } from "@/utils/orpc";

/** Who looks after this invitation: its two roles and three others. Pressing an empty one asks somebody in. */
export function TogetherPanel({ eventId, onInvite }: { eventId: string; onInvite: (place: Place) => void }) {
  const people = useQuery(orpc.partners.list.queryOptions({ input: { eventId } }));
  const occasion = useOccasion(eventId);
  if (people.isError && !people.data) return null;
  if (!people.data || !occasion) return <TogetherSkeleton />;
  const owner = people.data.some((p) => p.you && p.role === "owner");
  // A planner has a place of their own, before the five.
  const rest = people.data.filter((p) => p.place === null);
  return (
    <section aria-labelledby="together" className="grid content-between gap-6 rounded-xl bg-young p-6 text-[#12392a] md:p-8">
      <div>
        <h2 id="together" className="font-ceremony text-heading leading-tight">
          Who looks after it
        </h2>
        <p className="mt-1 text-label">Press a place to invite someone. They can add guests and see every reply.</p>
      </div>
      <ul className={cn("grid gap-x-2 gap-y-4", rest.length > 0 ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-5")}>
        {rest.map((p) => (
          <Seat key={p.userId} person={p} label={p.planner ? "Planner" : "Owner"} />
        ))}
        {seated(people.data, occasion).map(({ place, label, person }) =>
          person ? (
            <Seat key={label} person={person} label={label} />
          ) : owner ? (
            <li key={label}>
              <button type="button" onClick={() => onInvite(place)} aria-label={`Invite: ${label}`} className="group grid w-full justify-items-center gap-1.5 rounded-lg text-center text-label font-semibold">
                <span className="grid size-14 place-items-center rounded-full border-2 border-dashed border-[#12392a]/45 transition-[background-color,scale] duration-(--duration-fast) group-hover:bg-[#12392a]/10 group-active:scale-90">
                  <Plus className="size-5" strokeWidth={2} aria-hidden />
                </span>
                {label}
              </button>
            </li>
          ) : null,
        )}
      </ul>
    </section>
  );
}

function Seat({ person, label }: { person: Person; label: string }) {
  return (
    <li className="grid min-w-0 justify-items-center gap-1.5 text-center text-label font-semibold">
      <PersonAvatar name={person.name || person.email} size={56} />
      <span className="grid w-full">
        <span className="truncate">{person.you ? "You" : person.name || person.email}</span>
        <span className="font-normal opacity-80">{label}</span>
      </span>
    </li>
  );
}
