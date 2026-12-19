import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Copy, Eye, MoreHorizontal, Pencil, Printer, RotateCw, Send, Trash2, UserPlus, Users } from "lucide-react";
import { useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { AgeAvatar } from "@/components/age-figure";
import { BackLink } from "@/components/back-link";
import { CardPreview } from "@/components/card-preview";
import { canNativeShare, useGuestShare } from "@/components/guest-share";
import { guestStatus, StatusBadge, type GuestStatus } from "@/components/guest-status";
import { HostMeter, POLL_MS, StatusTiles } from "@/components/host-meter";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { Blob } from "@/components/joy-shapes";
import { NotFound } from "@/components/not-found";
import { PrintDialog } from "@/components/print-dialog";
import { toast } from "@invite-me/ui/components/toast";
import type { PartyView } from "@invite-me/api/invites/store";
import {
  ActionBar,
  AlertDialog,
  AlertDialogContent,
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  PageHeader,
  Skeleton,
  buttonStyles,
} from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_auth/invitations/$id/")({
  component: InvitationPage,
});

/** Guests who still need a nudge: not answered, not opened, or not sent yet. */
const NUDGE_STATUSES: readonly GuestStatus[] = ["awaiting", "not-opened", "not-shared"];

function titleCase(text: string) {
  return text.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

function InvitationPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  const parties = useQuery({
    ...orpc.parties.list.queryOptions({ input: { eventId: id } }),
    refetchInterval: POLL_MS,
  });
  const share = useGuestShare(id);
  const [adding, setAdding] = useState(false);
  const addGuestButton = useRef<HTMLButtonElement>(null);
  const [printing, setPrinting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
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
    return (
      <div className="grid gap-4" aria-busy>
        <Skeleton className="h-16 w-80 max-w-full rounded-md" />
        <Skeleton className="h-6 w-56 rounded-md" />
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    );
  }
  const { card } = invitation.data;
  const place = [card.venueName, card.city].map((s) => titleCase(s.trim())).filter(Boolean).join(", ");
  const sendLink = canNativeShare() ? share.share : share.openWhatsapp;

  return (
    <div>
      <PageHeader
        ceremony
        breadcrumbs={<BackLink to="/invitations" label="Invitations" />}
        title={invitationTitle(card)}
        description={[invitationDate(card), place].filter(Boolean).join(" · ")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/invitations/$id/guests" params={{ id }} className={buttonStyles({ variant: "primary" })}>
              <Users className="size-5" strokeWidth={1.75} aria-hidden /> Guests
            </Link>
            <Button ref={addGuestButton} variant="secondary" className="max-md:hidden" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
              Add guest
            </Button>
            <Link to="/invitations/$id/edit" params={{ id }} className={buttonStyles({ variant: "secondary" })}>
              <Pencil className="size-5" strokeWidth={1.75} aria-hidden /> Edit card
            </Link>
            <Button variant="secondary" className="max-md:hidden" icon={<Eye className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setPreviewing(true)}>
              Preview
            </Button>
            <Button variant="secondary" className="max-md:hidden" icon={<Printer className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setPrinting(true)}>
              Print or PDF
            </Button>
            <Menu>
              <MenuTrigger className={buttonStyles({ variant: "secondary", size: "icon" })} aria-label="More actions">
                <MoreHorizontal className="size-5" aria-hidden />
              </MenuTrigger>
              <MenuContent>
                <MenuItem className="md:hidden" onClick={() => setPreviewing(true)}>
                  <Eye className="size-5" aria-hidden /> Preview
                </MenuItem>
                <MenuItem className="md:hidden" onClick={() => setPrinting(true)}>
                  <Printer className="size-5" aria-hidden /> Print or PDF
                </MenuItem>
                <MenuItem disabled={duplicating} onClick={() => void duplicate()}>
                  <Copy className="size-5" aria-hidden /> Duplicate
                </MenuItem>
                <MenuSeparator />
                <MenuItem danger onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-5" aria-hidden /> Delete
                </MenuItem>
              </MenuContent>
            </Menu>
          </div>
        }
      />

      <div className="grid items-start gap-8 max-md:pb-20 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] 2xl:gap-12">
        <div className="grid justify-items-center">
          <button
            type="button"
            aria-label="Open full preview"
            onClick={() => setPreviewing(true)}
            className="relative grid place-items-center rounded-lg outline-none transition-transform duration-(--duration-fast) active:scale-[0.99]"
          >
            <Blob shape="bean" className="absolute inset-0 size-full text-mist" />
            <span className="relative">
              <InvitationThumb card={card} size="lg" />
            </span>
          </button>
        </div>

        <div className="grid min-w-0 gap-8">
          <section aria-labelledby="rsvp-status" className="grid gap-4">
            <h2 id="rsvp-status" className="font-ceremony text-[1.75rem] leading-tight tracking-[-0.02em] md:text-[2rem]">
              RSVP status
            </h2>
            <StatusTiles eventId={id} />
            <HostMeter eventId={id} />
          </section>

          {parties.data && <NeedsNudge parties={parties.data} eventId={id} onSend={sendLink} />}
        </div>
      </div>

      <CardPreview card={card} open={previewing} onOpenChange={setPreviewing} />

      <div className="h-24 md:hidden" aria-hidden />
      <ActionBar className="md:hidden">
        <Button size="lg" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
          Add guest
        </Button>
      </ActionBar>

      <AddGuestDialog eventId={id} open={adding} onOpenChange={setAdding} returnFocus={addGuestButton} />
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

function NeedsNudge({ parties, eventId, onSend }: { parties: PartyView[]; eventId: string; onSend: (party: PartyView) => void }) {
  if (parties.length === 0) return null;
  const pending = parties.filter((p) => NUDGE_STATUSES.includes(guestStatus(p))).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <section aria-labelledby="needs-nudge" className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="needs-nudge" className="font-ceremony text-[1.75rem] leading-tight tracking-[-0.02em] md:text-[2rem]">
          Needs a nudge
        </h2>
        <Link to="/invitations/$id/guests" params={{ id: eventId }} className={buttonStyles({ variant: "ghost" })}>
          See all
        </Link>
      </div>
      {pending.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface-raised px-4 py-4 text-text-muted">Everyone has opened their link or replied.</p>
      ) : (
        <ul className="grid gap-3">
          {pending.slice(0, 4).map((party) => (
            <li key={party.id} className="flex items-center gap-3 rounded-lg border border-border bg-surface-raised p-3">
              <AgeAvatar group={party.ageGroup ?? "adult"} name={party.displayName} gender={party.gender} couple={party.invitedAs === "couple"} className="size-12" />
              <div className="grid min-w-0 flex-1 justify-items-start gap-1">
                <p className="max-w-full truncate font-semibold">{party.displayName}</p>
                <StatusBadge status={guestStatus(party)} />
              </div>
              <Button variant="secondary" size="icon" aria-label={`Send ${party.displayName} their link`} onClick={() => onSend(party)}>
                <Send className="size-5" strokeWidth={1.75} aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
