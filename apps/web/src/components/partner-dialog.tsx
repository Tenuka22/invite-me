import { ROLE_NAMES } from "@invite-me/api/invites/card";
import type { Person, Place } from "@invite-me/api/invites/partners";
import { AlertDialog, AlertDialogContent, Button, Dialog, DialogContent, Skeleton, buttonStyles } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Copy, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import { PersonAvatar } from "@/components/person-avatar";
import { Line } from "@/components/skeletons";
import { seated, useOccasion } from "@/lib/guest-labels";
import { orpc } from "@/utils/orpc";

/** Who manages this invitation. The owner lets a partner in with a link; a partner can leave. */
export function PartnerDialog({ eventId, title, ask, open, onOpenChange }: { eventId: string; title: string; /** The place already chosen, so its link is made at once. */ ask?: Place | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Manage it together" description={`They can edit ${title}, add guests and see every reply. Only its owner can delete it.`} size="md">
        {open ? <People eventId={eventId} title={title} ask={ask ?? null} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function People({ eventId, title, ask }: { eventId: string; title: string; ask: Place | null }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const people = useQuery(orpc.partners.list.queryOptions({ input: { eventId } }));
  const [removing, setRemoving] = useState<Person | null>(null);
  const occasion = useOccasion(eventId);
  const link = useMutation(orpc.partners.createLink.mutationOptions({ onError: (error) => toast.error("Couldn't make the link", { description: error.message }) }));
  const { mutate: makeLink } = link;
  useEffect(() => {
    if (ask) makeLink({ eventId, place: ask });
  }, [ask, eventId, makeLink]);
  const remove = useMutation(
    orpc.partners.remove.mutationOptions({
      onSuccess: async () => {
        const left = removing?.you;
        toast.success(left ? "You left the invitation" : `${removing?.name || removing?.email} no longer has access`);
        setRemoving(null);
        link.reset();
        if (left) await navigate({ to: "/invitations" });
        await queryClient.invalidateQueries({ queryKey: left ? orpc.invitations.key() : orpc.partners.key() });
      },
      onError: (error) => toast.error("Couldn't remove them", { description: error.message }),
    }),
  );

  if (people.isError) {
    return (
      <div className="grid justify-items-start gap-3">
        <p>We couldn't load who manages this.</p>
        <Button variant="secondary" loading={people.isFetching} onClick={() => void people.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!people.data || !occasion) {
    return (
      <div role="status" aria-busy="true" aria-label="Loading people" className="grid gap-6">
        <div className="flex items-center gap-3 border-y border-border py-3">
          <Skeleton className="size-11 rounded-full" />
          <span className="grid flex-1">
            <Line className="w-32" />
            <Line className="w-48 text-label" />
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-11 w-36" />
          <Skeleton className="h-11 w-36" />
          <Skeleton className="h-11 w-44" />
        </div>
      </div>
    );
  }
  const owner = people.data.some((p) => p.you && p.role === "owner");
  const url = link.data ? `${window.location.origin}${link.data.path}` : null;
  const places = seated(people.data, occasion);
  const labelOf = (userId: string) => places.find((p) => p.person?.userId === userId)?.label;
  // One button for each kind of place that still has room.
  const open = places.filter((p, i) => !p.person && places.findIndex((q) => !q.person && q.place === p.place) === i);
  const askedFor = link.data ? link.variables?.place : undefined;
  const asked = askedFor === 1 || askedFor === 2 ? `the ${ROLE_NAMES[occasion][askedFor - 1]!.toLowerCase()}` : undefined;
  const message = `Look after the ${occasion} invitation for ${title} with me${asked ? ` as ${asked}` : ""}: ${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url!);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link", { description: "Press and hold the link to copy it." });
    }
  }

  return (
    <div className="grid gap-6">
      <ul className="divide-y divide-border border-y border-border">
        {people.data.map((p) => (
          <li key={p.userId} className="flex flex-wrap items-center gap-3 py-3">
            <PersonAvatar name={p.name || p.email} size={44} />
            <span className="grid min-w-0 flex-1">
              <span className="truncate font-bold">
                {p.name || p.email}
                {p.you ? " (you)" : ""}
              </span>
              <span className="truncate text-label text-text-muted">{labelOf(p.userId) ?? (p.planner ? "Planner" : p.role === "owner" ? "Owner" : "Partner")}{p.name ? `, ${p.email}` : ""}</span>
            </span>
            {p.role === "partner" && (owner || p.you) ? (
              <Button variant="secondary" size="compact" onClick={() => setRemoving(p)}>
                {p.you ? "Leave" : "Remove"}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>

      {owner ? (
        <section aria-label="Invite someone" className="grid justify-items-start gap-3">
          {url ? (
            <>
              <p className="w-full break-all rounded-md bg-sunken px-4 py-3 text-label">{url}</p>
              <p className="text-label text-text-muted">Send this only to {asked ?? "the person you're asking"}. It lets in the first person who uses it, and stops working after 7 days.</p>
              <div className="flex flex-wrap gap-2">
                <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener" className={buttonStyles({})}>
                  <Share2 className="size-5" aria-hidden /> Send on WhatsApp
                </a>
                <Button variant="secondary" icon={<Copy className="size-5" aria-hidden />} onClick={() => void copy()}>
                  Copy link
                </Button>
              </div>
            </>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {open
              .filter((place) => !(url && askedFor === place.place))
              .map(({ place, label }) => (
                <Button key={String(place)} variant="secondary" icon={<Link2 className="size-5" aria-hidden />} loading={link.isPending && link.variables.place === place} onClick={() => link.mutate({ eventId, place })}>
                  Invite {place === "other" ? "someone else" : `the ${label.toLowerCase()}`}
                </Button>
              ))}
          </div>
        </section>
      ) : null}

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent
          title={removing?.you ? "Leave this invitation?" : `Remove ${removing?.name || removing?.email}?`}
          description={removing?.you ? "You won't see it or its guests any more. The owner can let you back in." : "They won't be able to open the invitation or its guest list. Nothing they added is removed."}
          confirmLabel={removing?.you ? "Leave" : "Remove"}
          loading={remove.isPending}
          onConfirm={() => removing && remove.mutate({ eventId, userId: removing.userId })}
        />
      </AlertDialog>
    </div>
  );
}
