import type { PartyView } from "@invite-me/api/invites/store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, RotateCw, Search, UserPlus, Users } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { guestLink, useGuestShare } from "@/components/guest-share";
import { GuestRow } from "@/components/guest-row";
import { guestStatus, STATUS, STATUS_ORDER, type GuestStatus } from "@/components/guest-status";
import { POLL_MS } from "@/components/host-meter";
import { PrintDialog } from "@/components/print-dialog";
import { toast } from "@invite-me/ui/components/toast";
import {
  AlertDialog,
  AlertDialogContent,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  EmptyState,
  FilterChips,
  Input,
  Skeleton,
} from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";

type Filter = "all" | GuestStatus;

/** A horizontally scrolling strip that fades where more content is hidden, so clipping reads as scrollable. */
function ScrollFade({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: false, end: false });
  const measure = () => {
    const el = box.current?.firstElementChild as HTMLElement | null | undefined;
    if (!el) return;
    const start = el.scrollLeft > 4;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdge((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  };
  useLayoutEffect(() => {
    measure();
    const el = box.current?.firstElementChild;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const child of Array.from(el.children)) ro.observe(child);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  });
  const mask = `linear-gradient(to right, ${edge.start ? "transparent, black 3rem" : "black, black"}, ${edge.end ? "black calc(100% - 3rem), transparent" : "black, black"})`;
  return (
    <div ref={box} className="min-w-0" onScrollCapture={measure} style={{ maskImage: mask, WebkitMaskImage: mask }}>
      {children}
    </div>
  );
}

export function GuestList({ eventId, onAddFirst }: { eventId: string; onAddFirst: () => void }) {
  const queryClient = useQueryClient();
  const parties = useQuery({
    ...orpc.parties.list.queryOptions({ input: { eventId } }),
    refetchInterval: POLL_MS,
  });
  const share = useGuestShare(eventId);
  const revoke = useMutation(
    orpc.parties.revoke.mutationOptions({
      onSuccess: async () => {
        toast.success("Link revoked", { description: "That guest can no longer open the invitation." });
        setRevoking(null);
        await queryClient.invalidateQueries({ queryKey: orpc.parties.list.queryKey({ input: { eventId } }) });
      },
      onError: (error) => toast.error("Could not revoke the link", { description: error.message }),
    }),
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [revoking, setRevoking] = useState<PartyView | null>(null);
  const [linkOf, setLinkOf] = useState<PartyView | null>(null);
  const [printing, setPrinting] = useState<PartyView | null>(null);

  const counts = useMemo(() => {
    const c: Partial<Record<GuestStatus, number>> = {};
    for (const p of parties.data ?? []) {
      const s = guestStatus(p);
      c[s] = (c[s] ?? 0) + 1;
    }
    return c;
  }, [parties.data]);

  if (parties.isError && !parties.data) {
    return (
      <EmptyState
        title="Couldn't load your guests"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" icon={<RotateCw className="size-5" aria-hidden />} onClick={() => parties.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }
  if (!parties.data) {
    return (
      <div className="grid gap-3">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    );
  }
  if (parties.data.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No guests yet"
        description="Add your first guest to get a private invitation link."
        action={
          <Button icon={<UserPlus className="size-5" aria-hidden />} onClick={onAddFirst}>
            Add guest
          </Button>
        }
      />
    );
  }

  const needle = query.trim().toLowerCase();
  const visible = [...parties.data]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((p) => (filter === "all" || guestStatus(p) === filter) && (!needle || p.displayName.toLowerCase().includes(needle) || (p.seatLabel ?? "").toLowerCase().includes(needle)));

  const chips = [
    { value: "all", label: `All ${parties.data.length}` },
    ...[...STATUS_ORDER, "revoked" as const]
      .filter((s) => counts[s])
      .map((s) => {
        const Icon = STATUS[s].icon;
        return { value: s, label: `${STATUS[s].label} ${counts[s]}`, icon: <Icon className="size-4" strokeWidth={1.5} aria-hidden /> };
      }),
  ];

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 max-md:sticky max-md:top-[var(--header-h)] max-md:z-20 max-md:-mx-(--page-gutter) max-md:bg-background max-md:px-(--page-gutter) max-md:py-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-text-muted" aria-hidden />
        <Input
          type="search"
          aria-label="Search guests"
          placeholder="e.g. Nimal"
          autoComplete="off"
          className="pl-12"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <ScrollFade>
        <FilterChips
          aria-label="Filter guests by status"
          value={filter}
          onValueChange={(v) => setFilter(v as Filter)}
          options={chips}
          className="snap-x snap-proximity scroll-px-2 [&>*]:snap-start"
        />
      </ScrollFade>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No guests match"
          description="Try a different name or choose another status."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Clear search
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {visible.map((party) => (
            <GuestRow
              key={party.id}
              party={party}
              actions={{
                copy: share.copy,
                share: share.share,
                whatsapp: share.openWhatsapp,
                showLink: setLinkOf,
                print: setPrinting,
                revoke: setRevoking,
              }}
            />
          ))}
        </ul>
      )}

      <AlertDialog open={revoking !== null} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent
          title={`Revoke ${revoking?.displayName ?? "this"} link?`}
          description="That guest will no longer be able to open the invitation. This can't be undone."
          confirmLabel="Revoke link"
          loading={revoke.isPending}
          onConfirm={() => revoking && revoke.mutate({ id: revoking.id })}
        />
      </AlertDialog>

      <Dialog open={linkOf !== null} onOpenChange={(open) => !open && setLinkOf(null)}>
        <DialogContent
          title="Guest link"
          description={linkOf ? `Private link for ${linkOf.displayName}.` : undefined}
          size="sm"
          footer={
            <>
              <DialogClose render={<Button variant="secondary" />}>Close</DialogClose>
              <Button icon={<Copy className="size-5" aria-hidden />} onClick={() => linkOf && share.copy(linkOf)}>
                Copy link
              </Button>
            </>
          }
        >
          <p className="break-all rounded-md bg-sunken px-4 py-3 text-label text-text-muted">{linkOf ? guestLink(linkOf) : ""}</p>
        </DialogContent>
      </Dialog>

      <PrintDialog
        invitationId={eventId}
        guestId={printing?.id}
        open={printing !== null}
        onOpenChange={(open) => !open && setPrinting(null)}
      />
    </div>
  );
}
