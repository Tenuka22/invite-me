import { type Card, PRESETS as PRESET_IDS, type PresetId, occasionOf } from "@invite-me/api/invites/card";
import type { ListedInvitation } from "@invite-me/api/invites/store";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Copy, MailOpen, MoreHorizontal, Pencil, Plus, Printer, TriangleAlert, Trash2, UserPlus } from "lucide-react";
import { type ComponentProps, type ReactElement, useMemo, useState } from "react";

import { Sheaf } from "@/components/betel";
import { invitationTitle, shortDate } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { useNewInvitation } from "@/components/host-shell";
import { InvitationsSkeleton } from "@/components/skeletons";
import { type DesignPick, TemplatePicker } from "@/components/new-invitation-dialog";
import { toast } from "@invite-me/ui/components/toast";
import {
  AlertDialog,
  AlertDialogContent,
  Button,
  EmptyState,
  FilterChips,
  SearchField,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Pager,
  buttonStyles,
  usePages,
} from "@invite-me/ui/components";
import { InvitationStage } from "@/components/invitation-stage";
import { PartnerDialog } from "@/components/partner-dialog";
import { useAccount } from "@/lib/account";
import { LAID_OVER } from "@/lib/layout";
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

/** Everything else you can do with an invitation, behind one button, with the questions it asks. */
export function InvitationMenu({ invitation, trigger, onDeleted }: { invitation: Pick<ListedInvitation, "id" | "card" | "role">; trigger: ReactElement<ComponentProps<"button">>; onDeleted?: () => void }) {
  const navigate = useNavigate();
  const { id, card, role } = invitation;
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const account = useAccount().data;
  // A second wedding needs a planner; another birthday never does.
  const canCreate = account?.canCreate === true && (occasionOf(card) === "birthday" || account.canWed);
  const [sharing, setSharing] = useState(false);
  const title = invitationTitle(card);

  const remove = useMutation(
    orpc.invitations.remove.mutationOptions({
      onSuccess: async () => {
        setConfirmDelete(false);
        onDeleted?.();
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

  return (
    <>
      <Menu>
        <MenuTrigger render={trigger} disabled={duplicating}>
          {trigger.props.children}
        </MenuTrigger>
        <MenuContent>
          <MenuItem onClick={() => void navigate({ to: "/invitations/$id/edit", params: { id } })}>
            <Pencil className="size-5" strokeWidth={1.75} aria-hidden />
            Edit card
          </MenuItem>
          <MenuItem onClick={() => void navigate({ to: "/invitations/$id/print", params: { id } })}>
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
                Manage it together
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
    </>
  );
}

/** How far the replies have come, in words. */
export const repliesLine = ({ total, replied }: ListedInvitation["guests"]) => (total === 0 ? "No guests yet" : `${replied} of ${total} replied`);

/** One invitation as a row: its card, names, when and where, and the replies. `onPoint` runs as the pointer meets it. */
export function InvitationRow({ invitation, onPoint }: { invitation: ListedInvitation; onPoint?: () => void }) {
  const { id, card, role, guests } = invitation;
  return (
    <li onPointerEnter={onPoint} className="group relative flex items-center gap-4 rounded-lg p-2 pr-1 transition-colors duration-(--duration-fast) hover:bg-sunken has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus-ring">
      <InvitationThumb card={card} size="sm" className="w-12 shrink-0 transition-transform duration-(--duration-base) group-hover:-rotate-3 group-hover:scale-105" />
      <div className="grid min-w-0 flex-1 gap-x-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sm:items-center">
        <div className="min-w-0">
          <h3 className="truncate text-body font-semibold">
            <Link to="/invitations/$id" params={{ id }} className="outline-none after:absolute after:inset-0">
              {invitationTitle(card)}
            </Link>
          </h3>
          <p className="truncate text-label text-text-muted">{[shortDate(card), venueLine(card)].filter(Boolean).join(", ")}</p>
        </div>
        <p className="text-label sm:text-right">
          <span className="font-semibold">{repliesLine(guests)}</span>
          <span className="text-text-muted sm:block">
            <span className="sm:hidden">, </span>
            {role === "partner" ? "You're a partner" : daysLabel(card.date)}
          </span>
        </p>
      </div>
      <InvitationMenu
        invitation={invitation}
        trigger={
          <button type="button" aria-label={`More actions for ${invitationTitle(card)}`} className={buttonStyles({ variant: "ghost", size: "icon", className: "relative z-(--z-sticky)" })}>
            <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        }
      />
    </li>
  );
}

/** Starts the first invitation: every design, one tap to use it. */
function FirstInvitation() {
  const [picked, setPicked] = useState<DesignPick>({ preset: PRESET_IDS[0], look: {} });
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
        <Button size="lg" loading={create.isPending} onClick={() => create.mutate({ preset: picked.preset, look: picked.look })}>
          Use this design
        </Button>
      </div>
    </section>
  );
}

type ListFilter = "all" | "upcoming" | "past";

/** The signed-in invitations screen: every card on one stage, soonest wedding first, and a list to find one in once there are many. */
export function InvitationList({ title }: { title: string }) {
  const openNew = useNewInvitation();
  const canCreate = useAccount().data?.canCreate === true;
  const list = useQuery(orpc.invitations.list.queryOptions());
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ListFilter>("all");
  const { ordered, counts } = useMemo(() => {
    const all = list.data ?? [];
    const upcoming = all.filter((i) => daysUntil(i.card.date) >= 0).sort((a, b) => a.card.date.localeCompare(b.card.date));
    const past = all.filter((i) => daysUntil(i.card.date) < 0).sort((a, b) => b.card.date.localeCompare(a.card.date));
    return { ordered: { all: [...upcoming, ...past], upcoming, past }, counts: { all: all.length, upcoming: upcoming.length, past: past.length } };
  }, [list.data]);
  const needle = query.trim().toLowerCase();
  const shown = ordered[filter].filter((i) => !needle || `${invitationTitle(i.card)} ${venueLine(i.card)}`.toLowerCase().includes(needle));

  const { rows, top, pager } = usePages(shown, 12, `${filter} ${needle}`);

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <h1 className="flex items-baseline gap-3 font-ceremony text-display tracking-[-0.015em]">
        {title}
        {list.data ? <span className="text-heading tabular-nums opacity-70">{counts.all}</span> : null}
      </h1>
      {canCreate && counts.all > 0 ? (
        <Button variant="secondary" icon={<Plus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={openNew}>
          New invitation
        </Button>
      ) : null}
    </header>
  );

  if (!list.data && !list.isError) return <InvitationsSkeleton />;
  if (counts.all === 0) {
    return (
      <div className="grid gap-8">
        {header}
        {list.isError ? (
          <EmptyState
            icon={TriangleAlert}
            title="We could not load your invitations"
            description="Check your connection and try again."
            action={<Button onClick={() => void list.refetch()} loading={list.isFetching}>Try again</Button>}
          />
        ) : (
          <FirstInvitation />
        )}
      </div>
    );
  }
  const long = counts.all > 3;
  return (
    <div className="grid gap-6">
      <InvitationStage invitations={ordered.all} top={header} fill={!long} />
      {long ? (
        <section aria-label="All invitations" className={cn(LAID_OVER, "grid gap-4 rounded-xl bg-surface p-4 shadow-rest md:p-6")}>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-end">
            <SearchField hideLabel label="Find an invitation" value={query} onValueChange={setQuery} placeholder="Find by names or venue" />
            <FilterChips
              className="lg:justify-end"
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
          {shown.length === 0 ? (
            <EmptyState icon={MailOpen} title="No invitations match" description="Try a different name, or show all invitations." action={<Button variant="secondary" onClick={() => { setQuery(""); setFilter("all"); }}>Show all</Button>} />
          ) : (
            <div ref={top} className="grid scroll-mt-24 gap-4">
              <ul className="grid gap-x-6 xl:grid-cols-2">
                {rows.map((inv) => (
                  <InvitationRow key={inv.id} invitation={inv} />
                ))}
              </ul>
              <Pager {...pager} noun="invitations" />
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
