import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Copy, Eye, MoreHorizontal, Pencil, Printer, RotateCw, Trash2, UserPlus, Users } from "lucide-react";
import { useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { BackLink } from "@/components/back-link";
import { CardPreview } from "@/components/card-preview";
import { canNativeShare, useGuestShare } from "@/components/guest-share";
import { InvitationHeading } from "@/components/invitation-heading";
import { NotFound } from "@/components/not-found";
import { ReplyBoard } from "@/components/reply-board";
import { InvitationSkeleton } from "@/components/skeletons";
import { invitationTitle } from "@/components/invitation-card";
import { PartnerDialog } from "@/components/partner-dialog";
import { PrintDialog } from "@/components/print-dialog";
import { TogetherPanel } from "@/components/together-panel";
import { useAccount } from "@/lib/account";
import { toast } from "@invite-me/ui/components/toast";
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
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true, partners: true }),
  component: InvitationPage,
});

function InvitationPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  const parties = useParties(id);
  const share = useGuestShare(id);
  const canCreate = useAccount().data?.canCreate === true;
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
                {canCreate ? (
                  <MenuItem disabled={duplicating} onClick={() => void duplicate()}>
                    <Copy className="size-5" aria-hidden /> Duplicate
                  </MenuItem>
                ) : null}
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

      <TogetherPanel eventId={id} onInvite={() => setSharing(true)} />

      <div className="mt-2">
        <ReplyBoard eventId={id} onSend={sendLink} primary />
      </div>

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
