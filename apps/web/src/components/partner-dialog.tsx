import type { Person } from "@invite-me/api/invites/partners";
import { AlertDialog, AlertDialogContent, Button, Dialog, DialogContent, Skeleton, buttonStyles } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Copy, Link2, Share2 } from "lucide-react";
import { useState } from "react";

import { PersonAvatar } from "@/components/person-avatar";
import { useAccount } from "@/lib/account";
import { orpc } from "@/utils/orpc";

/** Who manages this invitation. The owner lets a partner in with a link; a partner can leave. */
export function PartnerDialog({ eventId, title, open, onOpenChange }: { eventId: string; title: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Manage it together" description={`Partners can edit ${title}, add guests and see every reply. Only its owner can delete it.`} size="md">
        {open ? <People eventId={eventId} title={title} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function People({ eventId, title }: { eventId: string; title: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const people = useQuery(orpc.partners.list.queryOptions({ input: { eventId } }));
  const planner = useAccount().data?.type === "planner";
  const [removing, setRemoving] = useState<Person | null>(null);
  const link = useMutation(orpc.partners.createLink.mutationOptions({ onError: (error) => toast.error("Couldn't make the link", { description: error.message }) }));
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
  if (!people.data) {
    return (
      <div role="status" aria-busy="true" aria-label="Loading people" className="grid gap-3">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-11 w-48" />
      </div>
    );
  }
  const owner = people.data.some((p) => p.you && p.role === "owner");
  const url = link.data ? `${window.location.origin}${link.data.path}` : null;
  const asked = link.variables?.side === 1 ? "bride" : link.variables?.side === 2 ? "groom" : null;
  const message = asked ? `You're the ${asked}. Here is your way into the wedding invitation for ${title}: ${url}` : `Help me manage our wedding invitation, ${title}: ${url}`;
  const taken = new Set(people.data.map((p) => p.side));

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
              <span className="truncate text-label text-text-muted">{p.side === 1 ? "Bride" : p.side === 2 ? "Groom" : p.role === "owner" ? "Owner" : "Partner"}{p.name ? `, ${p.email}` : ""}</span>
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
        <section aria-label={planner ? "Invite the bride and groom" : "Let your partner in"} className="grid justify-items-start gap-3">
          {url ? (
            <>
              <p className="w-full break-all rounded-md bg-sunken px-4 py-3 text-label">{url}</p>
              <p className="text-label text-text-muted">Send this only to {asked ? `the ${asked}` : "your partner"}. It lets in the first person who uses it, and stops working after 7 days.</p>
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
          {planner ? (
            <div className="flex flex-wrap gap-2">
              {([1, 2] as const).filter((side) => !taken.has(side) && !(url && link.variables?.side === side)).map((side) => (
                <Button key={side} variant="secondary" icon={<Link2 className="size-5" aria-hidden />} loading={link.isPending && link.variables.side === side} onClick={() => link.mutate({ eventId, side })}>
                  {side === 1 ? "Make the bride's link" : "Make the groom's link"}
                </Button>
              ))}
            </div>
          ) : url ? null : (
            <Button icon={<Link2 className="size-5" aria-hidden />} loading={link.isPending} onClick={() => link.mutate({ eventId })}>
              Make a link for your partner
            </Button>
          )}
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
