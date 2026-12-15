import { DatePicker } from "@invite-me/ui/components/date-picker";
import { type Card, cardSchema, DEFAULT_CARD } from "@invite-me/api/invites/card";
import { ORPCError } from "@orpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Check, CloudOff, Eye, Loader2, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { MapsLinkField, TextField } from "@/components/card-fields";
import { CardPreview } from "@/components/card-preview";
import { CustomizeList } from "@/components/customize-dialogs";
import { FlowBar } from "@/components/host-shell";
import { InvitationCard, invitationTitle } from "@/components/invitation-card";
import { NotFound } from "@/components/not-found";
import { toast } from "@invite-me/ui/components/toast";
import { Button, Card as Panel, EmptyState, Field, PageHeader, Skeleton, Textarea, TimeField } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { BackLink } from "@/components/back-link";
import { client, orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_auth/invitations/$id/edit")({
  component: CardEditor,
});

const AUTOSAVE_MS = 800;

function CardEditor() {
  const { id } = Route.useParams();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  if (invitation.isError) {
    if (invitation.error instanceof ORPCError && invitation.error.code === "NOT_FOUND") {
      return <NotFound inline title="We can't find that invitation" description="It may have been deleted, or the link is wrong." />;
    }
    return (
      <EmptyState
        icon={CloudOff}
        title="Could not open this card"
        description={invitation.error.message}
        action={<Button variant="primary" loading={invitation.isFetching} onClick={() => invitation.refetch()}>Retry</Button>}
      />
    );
  }
  if (!invitation.data) return <EditorSkeleton />;
  return <Editor key={invitation.data.id} id={id} initial={invitation.data.card} />;
}

function EditorSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading card" className="grid gap-6">
      <Skeleton className="h-11 w-24" />
      <Skeleton className="h-10 w-48" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid max-w-xl gap-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
        <Skeleton className="hidden aspect-[9/16] w-full max-w-[22rem] rounded-lg lg:block" />
      </div>
    </div>
  );
}

type Status = "saved" | "saving" | "invalid" | "failed";

const RAIL = [
  { id: "essentials", label: "Names" },
  { id: "date-time", label: "Date & time" },
  { id: "venue", label: "Venue" },
  { id: "hosts", label: "Hosts" },
  { id: "wording", label: "Wording" },
  { id: "schedule", label: "Event schedule" },
  { id: "greetings", label: "Contacts" },
  { id: "design", label: "Design & look" },
  { id: "rules", label: "Rules" },
] as const;

function Editor({ id, initial }: { id: string; initial: Card }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Card>(() => withContactName(initial, initial.name1));
  const [savedKey, setSavedKey] = useState(() => JSON.stringify(cardSchema.safeParse(initial).data ?? initial));
  const [failedKey, setFailedKey] = useState<string | null>(null);

  const save = useMutation(orpc.invitations.save.mutationOptions());

  const parsed = useMemo(() => cardSchema.safeParse(draft), [draft]);
  const errors = useMemo(() => {
    const out: Partial<Record<string, string>> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        out[key] ??= friendly(key, issue.message);
      }
    }
    return out;
  }, [parsed]);
  const key = parsed.success ? JSON.stringify(parsed.data) : null;

  function patch(changes: Partial<Card>) {
    setDraft((prev) => {
      const next = { ...prev, ...changes };
      return changes.name1 !== undefined ? withContactName(next, changes.name1, prev.name1) : next;
    });
  }
  function set<K extends keyof Card>(k: K, value: Card[K]) {
    patch({ [k]: value } as Partial<Card>);
  }

  // Autosave: wait for a pause in typing, then save the valid draft. Invalid drafts are never sent.
  useEffect(() => {
    if (!parsed.success || key === null || key === savedKey || key === failedKey || save.isPending) return;
    const timer = setTimeout(() => {
      save.mutate(
        { id, card: parsed.data },
        {
          onSuccess: () => {
            setSavedKey(key);
            setFailedKey(null);
            void queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
          },
          onError: (error) => {
            setFailedKey(key);
            toast.error("Could not save card", { description: error.message });
          },
        },
      );
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [parsed, key, savedKey, failedKey, save.isPending, id, save, queryClient]);

  // Leaving within the pause must not lose the last edits.
  const latest = useRef({ key, savedKey, card: parsed.success ? parsed.data : null });
  latest.current = { key, savedKey, card: parsed.success ? parsed.data : null };
  useEffect(
    () => () => {
      const { key: k, savedKey: s, card } = latest.current;
      if (card && k !== s) {
        void client.invitations.save({ id, card }).then(() => queryClient.invalidateQueries({ queryKey: orpc.invitations.key() }));
      }
    },
    [id, queryClient],
  );

  const status: Status = !parsed.success ? "invalid" : save.isPending ? "saving" : key === failedKey ? "failed" : key === savedKey ? "saved" : "saving";

  async function onDone() {
    if (!parsed.success) {
      toast.error("Check the highlighted fields", { description: "The card can't be saved until they are fixed." });
      return;
    }
    if (key !== savedKey) {
      try {
        await save.mutateAsync({ id, card: parsed.data });
        setSavedKey(key!);
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
      } catch (error) {
        setFailedKey(key);
        toast.error("Could not save card", { description: error instanceof Error ? error.message : undefined });
        return;
      }
    }
    toast.success("Card saved");
    await navigate({ to: "/invitations/$id", params: { id } });
  }

  const filled: Partial<Record<string, boolean>> = {
    essentials: Boolean(draft.name1.trim() && draft.name2.trim()),
    "date-time": Boolean(draft.date),
    venue: Boolean(draft.venueName.trim()),
  };
  const names = [draft.name1, draft.name2].map((n) => n.trim()).filter(Boolean).join(" & ");
  const [previewOpen, setPreviewOpen] = useState(false);
  const active = useActiveSection();

  return (
    <div>
      <PageHeader
        ceremony
        title={names ? invitationTitle(draft) : "Your card"}
        description="Edit the card. Changes save as you type."
        breadcrumbs={<BackLink to="/invitations/$id" params={{ id }} label="Invitation" />}
      />

      <div className="sticky top-[var(--header-h,4rem)] z-10 flex items-center gap-3 border-b border-border bg-background py-2 lg:hidden">
        <div className="w-10 shrink-0">
          <InvitationCard card={draft} mode="print"  />
        </div>
        <p className="min-w-0 flex-1 text-label text-text-muted">Live preview</p>
        <Button variant="secondary" icon={<Eye className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setPreviewOpen(true)}>
          Preview
        </Button>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] xl:grid-cols-[10rem_minmax(0,1fr)_minmax(0,24rem)] xl:gap-8">
        <nav aria-label="Sections" className="hidden xl:sticky xl:top-[calc(var(--header-h,4rem)+1.5rem)] xl:block">
          <ol className="grid gap-0.5 border-l border-border pl-2 text-label">
            {RAIL.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} aria-current={active === s.id ? "location" : undefined}
                  className={cn(
                    "relative flex min-h-11 items-center justify-between gap-2 rounded-full px-3 transition-colors",
                    active === s.id ? "bg-text font-semibold text-background" : "text-text-muted hover:bg-sunken hover:text-text",
                  )}>
                  {s.label}
                  {filled[s.id] ? <Check className="size-4 shrink-0 text-success" strokeWidth={2} aria-label="Filled in" /> : null}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid min-w-0 gap-4 pb-6">
          <Panel id="essentials" role="region" aria-labelledby="essentials-title" className="grid scroll-mt-24 gap-4">
            <h2 id="essentials-title" className="font-ceremony text-heading leading-[0.98] tracking-[-0.03em] text-text">
              Names
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="First name" placeholder="e.g. Binuri" value={draft.name1} max={40} error={errors.name1} onChange={(v) => set("name1", v)} />
              <TextField label="Second name" placeholder="e.g. Sameera" value={draft.name2} max={40} error={errors.name2} onChange={(v) => set("name2", v)} />
            </div>
          </Panel>

          <Panel id="date-time" role="region" aria-labelledby="date-time-title" className="grid scroll-mt-24 gap-4">
            <h2 id="date-time-title" className="font-ceremony text-heading leading-[0.98] tracking-[-0.03em] text-text">
              {"Date & time"}
            </h2>
            <DatePicker label="Date" error={errors.date} value={draft.date} onChange={(v) => set("date", v)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TimeField label="Starts" value={draft.timeFrom} onChange={(v) => set("timeFrom", v)} />
              <TimeField label="Ends (optional)" placeholder="2.30 PM" value={draft.timeTo} onChange={(v) => set("timeTo", v)} />
            </div>
          </Panel>

          <Panel id="venue" role="region" aria-labelledby="venue-title" className="grid scroll-mt-24 gap-4">
            <h2 id="venue-title" className="font-ceremony text-heading leading-[0.98] tracking-[-0.03em] text-text">
              Venue
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Venue" placeholder="e.g. The Kingsbury" value={draft.venueName} max={80} onChange={(v) => set("venueName", v)} />
              <TextField label="City" placeholder="e.g. Colombo" value={draft.city} max={60} onChange={(v) => set("city", v)} />
            </div>
            <MapsLinkField url={draft.mapsUrl} geo={draft.venueGeo} onChange={(mapsUrl, venueGeo) => patch({ mapsUrl, venueGeo })} />
          </Panel>

          <Panel role="region" aria-labelledby="customize-title" className="grid scroll-mt-24 gap-3">
            <h2 id="customize-title" className="font-ceremony text-heading leading-[0.98] tracking-[-0.03em] text-text">
              Hosts, wording and design
            </h2>
            <CustomizeList draft={draft} set={set} patch={patch} />
          </Panel>

          <Panel id="rules" role="region" aria-labelledby="rules-title" className="grid scroll-mt-24 gap-4">
            <h2 id="rules-title" className="font-ceremony text-heading leading-[0.98] tracking-[-0.03em] text-text">
              Rules
            </h2>
            <Field label="Note for every guest" optional description="Dress code or anything else.">
              <Textarea placeholder="e.g. No whites, please" maxLength={400} value={draft.rules} onChange={(e) => set("rules", e.target.value)} />
            </Field>
          </Panel>
        </div>

        <aside aria-label="Live preview" className="hidden lg:sticky lg:top-[calc(var(--header-h,4rem)+1.5rem)] lg:grid lg:gap-2">
          <div className="grid place-items-center rounded-xl bg-lilac p-4 xl:p-6">
            {/* Fits above the action bar, so the whole card is always in view. */}
            <div className="w-full" style={{ maxWidth: "min(100%, calc((100dvh - 15rem) * 0.5625))" }}>
              <InvitationCard card={draft} mode="print" className="shadow-overlay" />
            </div>
          </div>
          <p className="text-center text-label text-text-muted">Live preview · updates as you type</p>
        </aside>
      </div>

      <CardPreview card={draft} open={previewOpen} onOpenChange={setPreviewOpen} />

      <FlowBar>
        <div className="flex w-full items-center gap-3">
          <SaveIndicator status={status} onRetry={() => setFailedKey(null)} />
          <div className="ml-auto flex items-center gap-2">
            <Button variant="primary" size="lg" loading={save.isPending} onClick={onDone}>
              Done
            </Button>
          </div>
        </div>
      </FlowBar>
    </div>
  );
}

function friendly(key: string, message: string) {
  if (key === "name1" || key === "name2") return "Enter a name.";
  if (key === "date") return "Choose the date of the event.";
  return message;
}

/** Quiet, polite status for autosave. */
function SaveIndicator({ status, onRetry }: { status: Status; onRetry: () => void }) {
  return (
    <p aria-live="polite" className="flex min-w-0 items-center gap-2 text-label text-text-muted">
      {status === "saved" ? (
        <>
          <Check className="size-5 shrink-0 text-success" aria-hidden />
          Saved
        </>
      ) : null}
      {status === "saving" ? (
        <>
          <Loader2 className="size-5 shrink-0 animate-spin" aria-hidden />
          Saving…
        </>
      ) : null}
      {status === "invalid" ? (
        <span className="flex items-center gap-2 text-warning">
          <TriangleAlert className="size-5 shrink-0" aria-hidden />
          Fix the highlighted fields to save
        </span>
      ) : null}
      {status === "failed" ? (
        <span className="flex flex-wrap items-center gap-x-2 text-danger">
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          Could not save
          <Button variant="ghost" onClick={onRetry} className="h-11 px-3">
            Retry
          </Button>
        </span>
      ) : null}
    </p>
  );
}

/** The section in view, for the rail: the last one whose top has passed a line a third down the screen. */
function useActiveSection() {
  const [active, setActive] = useState<string>(RAIL[0].id);
  useEffect(() => {
    const update = () => {
      let current: string = RAIL[0].id;
      for (const s of RAIL) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight / 3) current = s.id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return active;
}

/**
 * The first contact guests can call defaults to the first name on the card. It follows that name while
 * the host has not typed a different one (empty, the sample "BINURI", or the previous first name).
 */
function withContactName(card: Card, name1: string, previous = name1): Card {
  const [first, ...rest] = card.rsvpContacts;
  if (!first) return card;
  const current = first.name.trim().toUpperCase();
  const follows = current === "" || current === DEFAULT_CARD.rsvpContacts[0]?.name.toUpperCase() || current === previous.trim().toUpperCase();
  if (!follows || first.name === name1) return card;
  return { ...card, rsvpContacts: [{ ...first, name: name1 }, ...rest] };
}
