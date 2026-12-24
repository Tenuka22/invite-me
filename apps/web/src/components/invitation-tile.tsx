import type { Card, PresetId } from "@invite-me/api/invites/card";
import type { ListedInvitation } from "@invite-me/api/invites/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Copy, MailOpen, MoreHorizontal, Pencil, Plus, Printer, Send, TriangleAlert, Trash2, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";

import { Sheaf } from "@/components/betel";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { useNewInvitation } from "@/components/host-shell";
import { TilesSkeleton } from "@/components/skeletons";
import { TemplatePicker } from "@/components/new-invitation-dialog";
import { toast } from "@invite-me/ui/components/toast";
import {
  AlertDialog,
  AlertDialogContent,
  Badge,
  Button,
  EmptyState,
  FilterChips,
  SearchField,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  buttonStyles,
} from "@invite-me/ui/components";
import { PartnerDialog } from "@/components/partner-dialog";
import { useAccount } from "@/lib/account";
import { orpc } from "@/utils/orpc";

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

/** What the host sees at a glance: no guests = Draft, guests but no replies = Shared, at least one reply = Replies in. */
export function StatusBadge({ total, replied }: ListedInvitation["guests"]) {
  if (total === 0) return <Badge tone="neutral" icon={Pencil}>Draft</Badge>;
  if (replied === 0) return <Badge tone="ceremony" icon={Send}>Shared</Badge>;
  return <Badge tone="success" icon={CheckCircle2}>Replies in</Badge>;
}


export function InvitationTile({ invitation }: { invitation: ListedInvitation }) {
  const { id, card, role, guests } = invitation;
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const canCreate = useAccount().data?.canCreate === true;
  const [sharing, setSharing] = useState(false);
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

  const replies = guests.total === 0 ? "No guests yet" : `${guests.replied} of ${guests.total} replied`;
  return (
    <li className="group relative grid grid-cols-[7rem_minmax(0,1fr)] gap-5 border-t-[3px] border-text pb-6 pt-5 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus-ring">
      <div style={{ viewTransitionName: `card-${id}` }}>
        <InvitationThumb card={card} size="sm" className="w-full transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:-rotate-2 group-hover:scale-[1.03]" />
      </div>
      <div className="flex min-w-0 flex-col gap-1.5 pr-10">
        <h2 className="font-ceremony text-display leading-none tracking-[-0.02em]">
          {/* The link covers the whole card; the menu sits above it. */}
          <Link to="/invitations/$id" params={{ id }} className="outline-none after:absolute after:inset-0">
            {title}
          </Link>
        </h2>
        <p className="text-label text-text-muted">{invitationDate(card)}</p>
        {venue ? <p className="truncate text-label text-text-muted">{venue}</p> : null}
        <p className="text-label font-bold">{daysLabel(card.date)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-2 text-label">
          <StatusBadge {...guests} />
          <span className="text-text-muted">{replies}</span>
          {role === "partner" ? <span className="text-text-muted">You're a partner</span> : null}
        </div>
      </div>
      <Menu>
        <MenuTrigger
          render={<Button variant="ghost" size="icon" aria-label={`More actions for ${title}`} disabled={duplicating} className="absolute right-0 top-3 z-(--z-sticky)" />}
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
          {canCreate ? (
            <MenuItem onClick={() => void duplicate()}>
              <Copy className="size-5" strokeWidth={1.75} aria-hidden />
              Duplicate
            </MenuItem>
          ) : null}
          {role === "owner" ? (
            <>
              <MenuItem onClick={() => setSharing(true)}>
                <UserPlus className="size-5" strokeWidth={1.75} aria-hidden />
                Invite bride or groom
              </MenuItem>
              <MenuSeparator />
              <MenuItem danger onClick={() => setConfirmDelete(true)}>
                <Trash2 className="size-5" strokeWidth={1.75} aria-hidden />
                Delete
              </MenuItem>
            </>
          ) : null}
        </MenuContent>
      </Menu>

      <PartnerDialog eventId={id} title={title} open={sharing} onOpenChange={setSharing} />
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
        art={<Sheaf counts={{ coming: 0, maybe: 0, declined: 0, waiting: 9 }} label="An empty sheaf of betel leaves" className="max-w-56" />}
        title="Make your first invitation"
        description="Pick a design. You can change every word on it afterwards."
        className="border-0 bg-transparent py-4"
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

type ListFilter = "all" | "upcoming" | "past";

/** The signed-in invitations screen: every card, soonest wedding first, with search and an upcoming/past filter once the list is long. */
export function InvitationList({ title }: { title: string }) {
  const openNew = useNewInvitation();
  const canCreate = useAccount().data?.canCreate === true;
  const list = useQuery(orpc.invitations.list.queryOptions());
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ListFilter>("all");
  const empty = list.data?.length === 0;
  const { shown, counts } = useMemo(() => {
    const all = list.data ?? [];
    const upcoming = all.filter((i) => daysUntil(i.card.date) >= 0).sort((a, b) => a.card.date.localeCompare(b.card.date));
    const past = all.filter((i) => daysUntil(i.card.date) < 0).sort((a, b) => b.card.date.localeCompare(a.card.date));
    const ordered = filter === "upcoming" ? upcoming : filter === "past" ? past : [...upcoming, ...past];
    const needle = query.trim().toLowerCase();
    const matching = needle ? ordered.filter((i) => `${invitationTitle(i.card)} ${venueLine(i.card)}`.toLowerCase().includes(needle)) : ordered;
    return { shown: matching, counts: { all: all.length, upcoming: upcoming.length, past: past.length } };
  }, [list.data, filter, query]);
  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="flex items-baseline gap-3 font-ceremony text-[clamp(2.5rem,5vw,4rem)] leading-[0.9] tracking-[-0.025em]">
          {title}
          {list.data ? <span className="text-heading text-text-muted tabular-nums">{counts.all}</span> : null}
        </h1>
        {empty ? null : (
          <div className="flex flex-wrap gap-2">
            <Link to="/designs" className={buttonStyles({ variant: "secondary" })}>
              Browse designs
            </Link>
            {canCreate ? (
              <Button icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={openNew}>
                New invitation
              </Button>
            ) : null}
          </div>
        )}
      </header>
      {list.isError ? (
        <EmptyState
          icon={TriangleAlert}
          title="We could not load your invitations"
          description="Check your connection and try again."
          action={<Button onClick={() => void list.refetch()} loading={list.isFetching}>Try again</Button>}
        />
      ) : !list.data ? (
        <TilesSkeleton />
      ) : empty ? (
        <FirstInvitation />
      ) : (
        <div className="grid gap-5">
          {counts.all > 4 ? (
            <div className="grid gap-3 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-end">
              <SearchField label="Find an invitation" value={query} onValueChange={setQuery} placeholder="Names or venue" />
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <FilterChips
                  aria-label="Show invitations"
                  value={filter}
                  onValueChange={(v) => setFilter(v as ListFilter)}
                  options={[
                    { value: "all", label: "All", count: counts.all },
                    { value: "upcoming", label: "Upcoming", count: counts.upcoming },
                    { value: "past", label: "Past", count: counts.past },
                  ]}
                />
              </div>
            </div>
          ) : null}
          {shown.length === 0 ? (
            <EmptyState icon={MailOpen} title="No invitations match" description="Try a different name, or show all invitations." action={<Button variant="secondary" onClick={() => { setQuery(""); setFilter("all"); }}>Show all</Button>} />
          ) : (
            <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((inv) => (
                <InvitationTile key={inv.id} invitation={inv} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
