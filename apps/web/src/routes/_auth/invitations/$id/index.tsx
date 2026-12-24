import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Copy, Eye, HeartHandshake, MoreHorizontal, Pencil, Printer, RotateCw, Send, Trash2, UserPlus, Users } from "lucide-react";
import { useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { BackLink } from "@/components/back-link";
import { CardPreview } from "@/components/card-preview";
import { canNativeShare, useGuestShare } from "@/components/guest-share";
import { FamilyList, NoReplies, ReplyCount } from "@/components/family-list";
import { guestStatus, type GuestStatus } from "@/components/guest-status";
import { InvitationHeading } from "@/components/invitation-heading";
import { NotFound } from "@/components/not-found";
import { InvitationSkeleton, RepliesSkeleton } from "@/components/skeletons";
import { invitationTitle } from "@/components/invitation-card";
import { PartnerDialog } from "@/components/partner-dialog";
import { PrintDialog } from "@/components/print-dialog";
import { TagEntry } from "@/components/tag-game/tag-entry";
import { toast } from "@invite-me/ui/components/toast";
import type { PartyView } from "@invite-me/api/invites/store";
import {
  AlertDialog,
  AlertDialogContent,
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  buttonStyles,
} from "@invite-me/ui/components";
import { useParties } from "@/lib/use-parties";
import { orpc } from "@/utils/orpc";
import { prefetchInvitation } from "@/lib/prefetch";

export const Route = createFileRoute("/_auth/invitations/$id/")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true }),
  component: InvitationPage,
});

/** Guests who still need a nudge: not answered, not opened, or not sent yet. */
const NUDGE_STATUSES: readonly GuestStatus[] = ["awaiting", "not-opened", "not-shared"];

function InvitationPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  const parties = useParties(id);
  const share = useGuestShare(id);
  const [adding, setAdding] = useState(false);
  const addGuestButton = useRef<HTMLButtonElement>(null);
  const [printing, setPrinting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const remove = useMutation(
    orpc.invitations.remove.mutationOptions({
      onSuccess: async () => {
        toast.success("Invitation deleted");
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
        await navigate({ to: "/invitations" });
      },
      onError: (error) => toast.error("Could not delete", { description: error.message }),
    }),
  );
  const undoCopy = useMutation(
    orpc.invitations.remove.mutationOptions({
      onSuccess: async () => {
        toast.info("Copy removed");
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
      },
      onError: (error) => toast.error("Could not remove the copy", { description: error.message }),
    }),
  );
  const create = useMutation(orpc.invitations.create.mutationOptions());
  const save = useMutation(orpc.invitations.save.mutationOptions());
  const duplicating = create.isPending || save.isPending;

  async function duplicate() {
    if (!invitation.data) return;
    const { card } = invitation.data;
    try {
      const copy = await create.mutateAsync({ preset: card.preset });
      await save.mutateAsync({ id: copy.id, card });
      await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
      toast.success("Invitation duplicated", {
        description: "Guests are not copied.",
        action: {
          label: "Undo",
          onClick: () => {
            undoCopy.mutate({ id: copy.id });
            void navigate({ to: "/invitations/$id", params: { id } });
          },
        },
      });
      await navigate({ to: "/invitations/$id", params: { id: copy.id } });
    } catch (error) {
      toast.error("Could not duplicate", { description: error instanceof Error ? error.message : undefined });
    }
  }

  if (invitation.isError) {
    if (invitation.error && "code" in invitation.error && invitation.error.code === "NOT_FOUND") {
      return <NotFound inline title="We can't find that invitation" description="It may have been deleted, or the link is wrong." />;
    }
    return (
      <div className="grid gap-4">
        <BackLink to="/invitations" label="Invitations" />
        <div className="rounded-lg border border-dashed border-border-strong px-6 py-10 text-center">
          <h1 className="text-title">Couldn't load this invitation</h1>
          <p className="mt-2 text-text-muted">Check your connection and try again.</p>
          <Button className="mt-4" variant="secondary" icon={<RotateCw className="size-5" aria-hidden />} onClick={() => invitation.refetch()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }
  if (!invitation.data) {
    return <InvitationSkeleton />;
  }
  const { card, role } = invitation.data;
  const sendLink = canNativeShare() ? share.share : share.openWhatsapp;

  return (
    <div className="grid gap-6">
      <BackLink to="/invitations" label="Invitations" />
      <InvitationHeading
        as="h1"
        card={card}
        poster={(art) => (
          <button type="button" aria-label="Open full preview" onClick={() => setPreviewing(true)} className="shrink-0 outline-offset-4" style={{ viewTransitionName: `card-${id}` }}>
            {art}
          </button>
        )}
        actions={
          <>
            <Link to="/invitations/$id/guests" params={{ id }} className={buttonStyles({ variant: parties.data?.length === 0 ? "secondary" : "primary" })}>
              <Users className="size-5" strokeWidth={1.75} aria-hidden /> Guests
            </Link>
            <Button ref={addGuestButton} variant="secondary" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
              Add guest
            </Button>
            <Link to="/invitations/$id/edit" params={{ id }} className={buttonStyles({ variant: "secondary" })}>
              <Pencil className="size-5" strokeWidth={1.75} aria-hidden /> Edit card
            </Link>
            <Button variant="secondary" className="max-md:hidden" icon={<Printer className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setPrinting(true)}>
              Print or PDF
            </Button>
            <Menu>
              <MenuTrigger className={buttonStyles({ variant: "secondary", size: "icon" })} aria-label="More actions">
                <MoreHorizontal className="size-5" aria-hidden />
              </MenuTrigger>
              <MenuContent>
                <MenuItem onClick={() => setPreviewing(true)}>
                  <Eye className="size-5" aria-hidden /> Preview
                </MenuItem>
                <MenuItem className="md:hidden" onClick={() => setPrinting(true)}>
                  <Printer className="size-5" aria-hidden /> Print or PDF
                </MenuItem>
                <MenuItem disabled={duplicating} onClick={() => void duplicate()}>
                  <Copy className="size-5" aria-hidden /> Duplicate
                </MenuItem>
                <MenuItem onClick={() => setSharing(true)}>
                  <HeartHandshake className="size-5" aria-hidden /> Manage together
                </MenuItem>
                {role === "owner" ? (
                  <>
                    <MenuSeparator />
                    <MenuItem danger onClick={() => setConfirmDelete(true)}>
                      <Trash2 className="size-5" aria-hidden /> Delete
                    </MenuItem>
                  </>
                ) : null}
              </MenuContent>
            </Menu>
          </>
        }
      />

      {parties.isPending ? (
        <div className="mt-2">
          <RepliesSkeleton />
        </div>
      ) : (
      <div className="mt-2 grid border-t-[3px] border-text lg:grid-cols-[7fr_5fr]">
        <section aria-label="Replies" className={parties.data?.length ? "py-8 lg:pr-14" : "py-8 lg:col-span-2"}>
          <ReplyCount
            eventId={id}
            empty={
              <NoReplies>
                <Button icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
                  Add your first family
                </Button>
              </NoReplies>
            }
          />
          <TagEntry eventId={id} className="mt-8" />
        </section>
        {parties.data?.length ? <NeedsNudge parties={parties.data} eventId={id} onSend={sendLink} /> : null}
      </div>
      )}

      <CardPreview card={card} open={previewing} onOpenChange={setPreviewing} />

      <AddGuestDialog eventId={id} open={adding} onOpenChange={setAdding} returnFocus={addGuestButton} />
      <PartnerDialog eventId={id} title={invitationTitle(card)} open={sharing} onOpenChange={setSharing} />
      <PrintDialog invitationId={id} open={printing} onOpenChange={setPrinting} />
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent
          title="Delete this invitation?"
          description="This removes the invitation and all its guest links. This can't be undone."
          confirmLabel="Delete invitation"
          loading={remove.isPending}
          onConfirm={() => remove.mutate({ id })}
        />
      </AlertDialog>
    </div>
  );
}

/** Families who have not answered, each with their link one tap away. */
function NeedsNudge({ parties, eventId, onSend }: { parties: PartyView[]; eventId: string; onSend: (party: PartyView) => void }) {
  const pending = parties.filter((p) => NUDGE_STATUSES.includes(guestStatus(p))).sort((a, b) => b.createdAt - a.createdAt);
  const unmarked = parties.filter((p) => guestStatus(p) === "in-person").length;
  return (
    <section aria-labelledby="needs-nudge" className="border-border lg:border-l lg:pl-10 lg:pt-8">
      <h2 id="needs-nudge" className="font-ceremony text-heading leading-tight">
        Needs a nudge
      </h2>
      {pending.length === 0 ? (
        <p className="mt-3 text-body text-text-muted">
          {unmarked === 0 ? "Everyone has replied." : `Nobody needs a reminder. ${unmarked} ${unmarked === 1 ? "guest invited in person has" : "guests invited in person have"} no answer yet.`}
        </p>
      ) : (
        <FamilyList
          className="mt-2"
          parties={pending.slice(0, 5)}
          action={(party) => (
            <Button variant="secondary" size="icon" aria-label={`Send ${party.displayName} their link`} onClick={() => onSend(party)}>
              <Send className="size-5" strokeWidth={1.75} aria-hidden />
            </Button>
          )}
        />
      )}
      <Link to="/invitations/$id/guests" params={{ id: eventId }} className="inline-flex min-h-11 items-center font-bold underline">
        Open the guest list
      </Link>
    </section>
  );
}
