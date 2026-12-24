import { DatePicker } from "@invite-me/ui/components/date-picker";
import { type Card, cardSchema, DEFAULT_CARD } from "@invite-me/api/invites/card";
import { ORPCError } from "@orpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Check, CloudOff, Eye, Loader2, TriangleAlert } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { MapsLinkField, TextField } from "@/components/card-fields";
import { CardPreview } from "@/components/card-preview";
import { CustomizeList } from "@/components/customize-dialogs";
import { FlowBar } from "@/components/host-shell";
import { InvitationCard, invitationTitle } from "@/components/invitation-card";
import { EditorSkeleton } from "@/components/skeletons";
import { NotFound } from "@/components/not-found";
import { toast } from "@invite-me/ui/components/toast";
import { Button, Dialog, DialogContent, EmptyState, Field, PageHeader, Textarea, TimeField } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { BackLink } from "@/components/back-link";
import { client, orpc } from "@/utils/orpc";
import { prefetchInvitation } from "@/lib/prefetch";

export const Route = createFileRoute("/_auth/invitations/$id/edit")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id),
  component: CardEditor,
});

/** A pause in typing before saving. Longer means fewer writes against the daily allowance. */
const AUTOSAVE_MS = 1200;

function CardEditor() {
  const { id } = Route.useParams();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  /** Raised to start the editor again from the newest saved card. */
  const [loads, setLoads] = useState(0);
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
  return (
    <Editor
      key={`${id}-${loads}`}
      id={id}
      initial={invitation.data.card}
      rev={invitation.data.rev}
      onReload={async () => {
        await invitation.refetch();
        setLoads((n) => n + 1);
      }}
    />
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

const isConflict = (error: unknown) => error instanceof ORPCError && error.code === "CONFLICT";

function Editor({ id, initial, rev, onReload }: { id: string; initial: Card; rev: number; onReload: () => Promise<void> }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Card>(() => withContactName(initial, initial.name1));
  const [savedKey, setSavedKey] = useState(() => JSON.stringify(cardSchema.safeParse(initial).data ?? initial));
  const [failedKey, setFailedKey] = useState<string | null>(null);

  /** The version this draft started from. The server refuses a save over a newer one. */
  const baseRev = useRef<number | undefined>(rev);
  const inFlight = useRef<Promise<unknown>>(Promise.resolve());
  const [conflict, setConflict] = useState(false);
  const [reloading, setReloading] = useState(false);
  const save = useMutation({
    mutationFn: (card: Card) => {
      const request = client.invitations.save({ id, card, rev: baseRev.current }).then((saved) => {
        baseRev.current = saved.rev;
        // The server sent the saved card back, so nothing has to be read again.
        queryClient.setQueryData(orpc.invitations.get.queryKey({ input: { id } }), saved);
        void queryClient.invalidateQueries({ queryKey: orpc.invitations.list.queryKey() });
      });
      inFlight.current = request.catch(() => undefined);
      return request;
    },
  });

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
    if (!parsed.success || key === null || key === savedKey || key === failedKey || save.isPending || conflict) return;
    const timer = setTimeout(() => {
      save.mutate(
        parsed.data,
        {
          onSuccess: () => {
            setSavedKey(key);
            setFailedKey(null);
          },
          onError: (error) => {
            if (isConflict(error)) return setConflict(true);
            setFailedKey(key);
            toast.error("Could not save card", { description: error.message });
          },
        },
      );
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [parsed, key, savedKey, failedKey, save.isPending, save, conflict]);

  // Leaving within the pause must not lose the last edits.
  const latest = useRef({ key, savedKey, conflict, card: parsed.success ? parsed.data : null });
  latest.current = { key, savedKey, conflict, card: parsed.success ? parsed.data : null };
  useEffect(
    () => () => {
      const { key: k, savedKey: s, conflict: clash, card } = latest.current;
      if (!card || k === s || clash) return;
      // A save already on its way must land first, or this one would look like a clash with it.
      void inFlight.current
        .then(() => client.invitations.save({ id, card, rev: baseRev.current }))
        .then(() => queryClient.invalidateQueries({ queryKey: orpc.invitations.key() }))
        .catch((error) => toast.error("Your last change to the card wasn't saved", { description: error instanceof Error ? error.message : undefined }));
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
        await inFlight.current;
        await save.mutateAsync(parsed.data);
        setSavedKey(key!);
      } catch (error) {
        if (isConflict(error)) return setConflict(true);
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
      <Dialog open={conflict} onOpenChange={() => undefined}>
        <DialogContent
          title="Your partner changed this card"
          description="It was saved somewhere else while you were editing. Which version do you want to keep?"
          size="sm"
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  // Saving without a version replaces whatever is there.
                  baseRev.current = undefined;
                  setConflict(false);
                }}
              >
                Keep mine
              </Button>
              <Button
                loading={reloading}
                onClick={() => {
                  setReloading(true);
                  latest.current.card = null;
                  void onReload();
                }}
              >
                Use theirs
              </Button>
            </>
          }
        >
          <p className="text-text-muted">Keeping yours replaces their changes. Using theirs drops the changes you made since your last save.</p>
        </DialogContent>
      </Dialog>
      <PageHeader
        title={names ? invitationTitle(draft) : "Your card"}
        description="Edit the card. Changes save as you type."
        breadcrumbs={<BackLink to="/invitations/$id" params={{ id }} label="Invitation" />}
      />

      <div className="sticky top-0 z-10 max-md:-mx-(--gutter) max-md:px-(--gutter) md:top-[var(--header-h,4rem)] flex items-center gap-3 border-b border-border bg-background py-2 lg:hidden">
        <div className="w-10 shrink-0">
          <InvitationCard card={draft} mode="print" className="paper-sm" />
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
                    "relative flex min-h-11 items-center justify-between gap-2 rounded-md px-3 transition-colors",
                    active === s.id ? "bg-text font-semibold text-background" : "text-text-muted hover:bg-sunken hover:text-text",
                  )}>
                  {s.label}
                  {filled[s.id] ? <Check className="size-4 shrink-0" strokeWidth={2} aria-label="Filled in" /> : null}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid min-w-0 gap-12 pb-6">
          <EditorSection id="essentials" labelId="essentials-title" title="Names">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="First name" placeholder="e.g. Binuri" value={draft.name1} max={40} error={errors.name1} onChange={(v) => set("name1", v)} />
              <TextField label="Second name" placeholder="e.g. Sameera" value={draft.name2} max={40} error={errors.name2} onChange={(v) => set("name2", v)} />
            </div>
          </EditorSection>

          <EditorSection id="date-time" labelId="date-time-title" title="Date & time">
            <DatePicker label="Date" error={errors.date} value={draft.date} onChange={(v) => set("date", v)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TimeField label="Starts" value={draft.timeFrom} onChange={(v) => set("timeFrom", v)} />
              <TimeField label="Ends (optional)" placeholder="2.30 PM" value={draft.timeTo} onChange={(v) => set("timeTo", v)} />
            </div>
          </EditorSection>

          <EditorSection id="venue" labelId="venue-title" title="Venue">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Venue" placeholder="e.g. The Kingsbury" value={draft.venueName} max={80} onChange={(v) => set("venueName", v)} />
              <TextField label="City" placeholder="e.g. Colombo" value={draft.city} max={60} onChange={(v) => set("city", v)} />
            </div>
            <MapsLinkField url={draft.mapsUrl} geo={draft.venueGeo} onChange={(mapsUrl, venueGeo) => patch({ mapsUrl, venueGeo })} />
          </EditorSection>

          <EditorSection labelId="customize-title" title="Hosts, wording and design">
            <CustomizeList draft={draft} set={set} patch={patch} />
          </EditorSection>

          <EditorSection id="rules" labelId="rules-title" title="Rules">
            <Field label="Note for every guest" optional description="Dress code or anything else.">
              <Textarea placeholder="e.g. No whites, please" maxLength={400} value={draft.rules} onChange={(e) => set("rules", e.target.value)} />
            </Field>
          </EditorSection>
        </div>

        <aside aria-label="Live preview" className="hidden lg:sticky lg:top-24 lg:grid lg:gap-3 lg:self-start">
          {/* Fits between the nav pill and the action bar, so the whole card is always in view. */}
          <div className="mx-auto w-full" style={{ maxWidth: "min(100%, calc((100dvh - 14rem) * 0.5625))" }}>
            <InvitationCard card={draft} mode="print" />
          </div>
          <p className="text-center text-label text-text-muted">Updates as you type</p>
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

/** One step of the card: a ruled heading and its fields. */
function EditorSection({ id, labelId, title, children }: { id?: string; labelId: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={labelId} className="grid scroll-mt-24 gap-5 border-t-[3px] border-text pt-5">
      <h2 id={labelId} className="font-ceremony text-display leading-none tracking-[-0.02em]">
        {title}
      </h2>
      {children}
    </section>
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
