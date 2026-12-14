import type { Card, PresetId } from "@invite-me/api/invites/card";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Copy, MailOpen, MoreHorizontal, Pencil, Printer, Send, TriangleAlert, Trash2 } from "lucide-react";
import { useState } from "react";

import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { TemplatePicker } from "@/components/new-invitation-dialog";
import { ListSkeleton } from "@/components/skeletons";
import { toast } from "@invite-me/ui/components/toast";
import {
  AlertDialog,
  AlertDialogContent,
  Badge,
  Button,
  EmptyState,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  PageHeader,
} from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";

type Invitation = { id: string; card: Card };

/** Whole days from today (host's local date) to a YYYY-MM-DD card date; both read as UTC so DST cannot shift it. */
export function daysUntil(date: string, now = new Date()) {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((Date.UTC(y!, m! - 1, d!) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);
}

/** "Today", "Tomorrow", "In 12 days", "Took place 3 days ago". */
export function daysLabel(date: string) {
  const days = daysUntil(date);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days > 1) return `In ${days} days`;
  return days === -1 ? "Took place yesterday" : `Took place ${-days} days ago`;
}

function titleCase(text: string) {
  return text.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

/** "Beach Resort, Weligama": only the parts that exist, joined with a comma and no stray space. */
export function venueLine(card: Card) {
  return [card.venueName, card.city]
    .map((part) => titleCase(part.trim()))
    .filter(Boolean)
    .join(", ");
}

/** Creates an invitation from a design, then opens it for editing. */
export function useCreateInvitation() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation(
    orpc.invitations.create.mutationOptions({
      onSuccess: async (inv) => {
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
        toast.success("Invitation created");
        await navigate({ to: "/invitations/$id/edit", params: { id: inv.id } });
      },
      onError: (error) => toast.error("Could not create the invitation", { description: error.message }),
    }),
  );
}

/**
 * What the host sees at a glance, worked out from the guest list:
 * no guests = Draft, guests but no replies = Shared, at least one reply = Replies in.
 */
export function useSummary(eventId: string) {
  const parties = useQuery(orpc.parties.list.queryOptions({ input: { eventId } }));
  if (!parties.data) return { loading: !parties.isError, total: 0, replied: 0 };
  const active = parties.data.filter((p) => p.status !== "revoked");
  return { loading: false, total: active.length, replied: active.filter((p) => p.status === "responded").length };
}

export function StatusBadge({ loading, total, replied }: { loading: boolean; total: number; replied: number }) {
  if (loading) return null;
  if (total === 0) return <Badge tone="neutral" icon={Pencil}>Draft</Badge>;
  if (replied === 0) return <Badge tone="ceremony" icon={Send}>Shared</Badge>;
  return <Badge tone="success" icon={CheckCircle2}>Replies in</Badge>;
}


export function InvitationTile({ invitation }: { invitation: Invitation }) {
  const { id, card } = invitation;
  const queryClient = useQueryClient();
  const summary = useSummary(id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const title = invitationTitle(card);
  const venue = venueLine(card);

  const remove = useMutation(
    orpc.invitations.remove.mutationOptions({
      onSuccess: async () => {
        setConfirmDelete(false);
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
        toast.success("Invitation deleted");
      },
      onError: (error) => toast.error("Could not delete the invitation", { description: error.message }),
    }),
  );

  const create = useMutation(orpc.invitations.create.mutationOptions());
  const save = useMutation(orpc.invitations.save.mutationOptions());
  const undo = useMutation(
    orpc.invitations.remove.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
        toast.info("Copy removed");
      },
      onError: (error) => toast.error("Could not remove the copy", { description: error.message }),
    }),
  );
  const duplicating = create.isPending || save.isPending;

  async function duplicate() {
    try {
      const copy = await create.mutateAsync({ preset: card.preset as PresetId });
      await save.mutateAsync({ id: copy.id, card: { ...card } });
      await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
      toast.success("Invitation duplicated", {
        description: title,
        action: { label: "Undo", onClick: () => undo.mutate({ id: copy.id }) },
      });
    } catch (error) {
      await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
      toast.error("Could not duplicate the invitation", { description: error instanceof Error ? error.message : undefined });
    }
  }

  const replies = summary.loading ? "Counting replies…" : summary.total === 0 ? "No guests yet" : `${summary.replied} of ${summary.total} replied`;
  return (
    <li className="relative flex gap-4 rounded-lg border border-border bg-surface p-3 transition-[border-color] duration-(--duration-fast) hover:border-border-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus-ring">
      <InvitationThumb card={card} size="sm" className="shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-1">
        <h2 className="font-ceremony text-title font-medium leading-tight">
          {/* The link covers the whole tile; the menu sits above it. */}
          <Link to="/invitations/$id" params={{ id }} className="outline-none after:absolute after:inset-0 after:rounded-lg">
            {title}
          </Link>
        </h2>
        <p className="text-label text-text-muted">{invitationDate(card)}</p>
        {venue ? <p className="truncate text-label text-text-muted">{venue}</p> : null}
        <p className="text-label font-medium text-ceremony-text">{daysLabel(card.date)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-label">
          <StatusBadge {...summary} />
          <span className="text-text-muted">{replies}</span>
        </div>
      </div>
      <Menu>
        <MenuTrigger
          render={<Button variant="ghost" size="icon" aria-label={`More actions for ${title}`} disabled={duplicating} className="relative z-(--z-sticky) -mr-1 -mt-1 shrink-0" />}
        >
          <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
        </MenuTrigger>
        <MenuContent>
          <MenuItem render={<Link to="/invitations/$id/edit" params={{ id }} />}>
            <Pencil className="size-5" strokeWidth={1.75} aria-hidden />
            Edit card
          </MenuItem>
          <MenuItem render={<Link to="/invitations/$id/print" params={{ id }} />}>
            <Printer className="size-5" strokeWidth={1.75} aria-hidden />
            Print or PDF
          </MenuItem>
          <MenuItem onClick={() => void duplicate()}>
            <Copy className="size-5" strokeWidth={1.75} aria-hidden />
            Duplicate
          </MenuItem>
          <MenuSeparator />
          <MenuItem danger onClick={() => setConfirmDelete(true)}>
            <Trash2 className="size-5" strokeWidth={1.75} aria-hidden />
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent
          title="Delete this invitation?"
          description={`${title} and its guest list will be removed for good. Links you already shared will stop working.`}
          confirmLabel="Delete invitation"
          loading={remove.isPending}
          onConfirm={() => remove.mutate({ id })}
        />
      </AlertDialog>
    </li>
  );
}

/** Starts the first invitation: every design, one tap to use it. */
function FirstInvitation() {
  const [picked, setPicked] = useState<PresetId | null>(null);
  const create = useCreateInvitation();
  return (
    <section aria-label="Choose a design" className="grid gap-5">
      <EmptyState
        icon={MailOpen}
        title="Make your first invitation"
        description="Pick a design. You can change every word on it afterwards."
        className="border-solid bg-surface"
      />
      <TemplatePicker value={picked} onChange={setPicked} />
      <div>
        <Button size="lg" disabled={!picked} loading={create.isPending} onClick={() => picked && create.mutate({ preset: picked })}>
          Use this design
        </Button>
      </div>
    </section>
  );
}

/** The signed-in list screen, shared by Home and Invitations. */
export function InvitationList({ title }: { title: string }) {
  const list = useQuery(orpc.invitations.list.queryOptions());
  const empty = list.data?.length === 0;
  return (
    <>
      <PageHeader title={title} description="Every card you have made. Open one to manage its guests and settings." />
      {list.isError ? (
        <EmptyState
          icon={TriangleAlert}
          title="We could not load your invitations"
          description="Check your connection and try again."
          action={<Button onClick={() => void list.refetch()} loading={list.isFetching}>Try again</Button>}
        />
      ) : !list.data ? (
        <ListSkeleton />
      ) : empty ? (
        <FirstInvitation />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {list.data.map((inv) => (
            <InvitationTile key={inv.id} invitation={inv} />
          ))}
        </ul>
      )}
    </>
  );
}
