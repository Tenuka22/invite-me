import { type Card, cardSchema, defaultCard, honourees, occasionOf } from "@invite-me/api/invites/card";
import { Button, Dialog, DialogContent, EmptyState, LIVE_SHEET_HEIGHT, LiveSheet, buttonStyles } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { WIDE, useMediaQuery } from "@invite-me/ui/lib/hooks/use-media-query";
import { cn } from "@invite-me/ui/lib/utils";
import { ORPCError } from "@orpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Check, ChevronRight, CloudOff, Eye, Loader2, Redo2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { GROUPS, type GroupId } from "@/components/card-groups";
import { LiveCardParts } from "@/components/card-parts";
import { GuestPreview } from "@/components/guest-preview";
import { useFullScreen } from "@/components/host-shell";
import { invitationTitle } from "@/components/invitation-card";
import { NotFound } from "@/components/not-found";
import { DeskPageSkeleton, EditorSkeleton } from "@/components/skeletons";
import { edit, redo, startHistory, undo } from "@/lib/history";
import { prefetchInvitation } from "@/lib/prefetch";
import { client, orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_auth/invitations/$id/edit")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id),
  component: CardEditor,
  pendingComponent: DeskPageSkeleton,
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

const isConflict = (error: unknown) => error instanceof ORPCError && error.code === "CONFLICT";

function Editor({ id, initial, rev, onReload }: { id: string; initial: Card; rev: number; onReload: () => Promise<void> }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [history, setHistory] = useState(() => startHistory(withContactName(initial, initial.name1)));
  const draft = history.now;
  /** Raised by undo and redo, so fields that keep their own text start again from the card. */
  const [jumps, setJumps] = useState(0);
  // Counting the draft as saved, contact name filled in or not, so opening a card never saves it.
  const [savedKey, setSavedKey] = useState(() => JSON.stringify(cardSchema.safeParse(draft).data ?? draft));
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
    setHistory((h) => {
      const next = { ...h.now, ...changes };
      return edit(h, changes.name1 !== undefined ? withContactName(next, changes.name1, h.now.name1) : next, Object.keys(changes).join());
    });
  }
  function set<K extends keyof Card>(k: K, value: Card[K]) {
    patch({ [k]: value } as Partial<Card>);
  }
  const step = useCallback((way: typeof undo<Card>) => {
    setHistory(way);
    setJumps((n) => n + 1);
  }, []);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      step(key === "y" || event.shiftKey ? redo : undo);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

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
      const wrong = groupWithError(errors);
      if (wrong) setGroup(wrong);
      toast.error("Something is missing", { description: "Fill in the marked field to save the card." });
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
    await navigate({ to: "/invitations/$id", params: { id } });
  }

  const names = honourees(draft).map((n) => n.trim()).filter(Boolean).join(" & ");
  const [previewOpen, setPreviewOpen] = useState(false);
  const wide = useMediaQuery(WIDE);
  // A new card still has the sample names, so the first thing to do is already open.
  const [group, setGroup] = useState<GroupId | null>(() => (initial.name1 === defaultCard(initial.preset).name1 && initial.name2 === defaultCard(initial.preset).name2 ? "names" : null));
  const current = GROUPS.find((g) => g.id === group);
  /** The sheet keeps its content while it slides away. */
  const [last, setLast] = useState(current);
  if (current && current !== last) setLast(current);
  const sheet = current ?? last;
  const wrongGroup = groupWithError(errors);
  useFullScreen();
  const fields = sheet ? <div key={`${sheet.id}-${jumps}`}>{sheet.render({ draft, set, patch, errors })}</div> : null;

  return (
    <div className="fixed inset-0 flex flex-col bg-background">
      <Dialog open={conflict} onOpenChange={() => undefined}>
        <DialogContent
          title="This card changed somewhere else"
          description="Someone saved it while you were editing. Which one do you want to keep?"
          size="sm"
          mustAnswer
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

      <header className="flex shrink-0 items-center gap-1 px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:gap-2 md:px-4">
        <Link to="/invitations/$id" params={{ id }} aria-label="Back to the invitation" className={cn(buttonStyles({ variant: "ghost", size: "icon" }), "rounded-full")}>
          <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className={cn("truncate font-ceremony text-body leading-tight max-sm:sr-only")}>{names ? invitationTitle(draft) : "Your card"}</h1>
          <SaveIndicator status={status} onRetry={() => setFailedKey(null)} />
        </div>
        <Button variant="ghost" size="icon" aria-label="Undo" title="Undo (Ctrl Z)" className="rounded-full" disabled={history.past.length === 0} onClick={() => step(undo)}>
          <Undo2 className="size-5" strokeWidth={1.75} aria-hidden />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Redo" title="Redo (Ctrl Shift Z)" className="rounded-full" disabled={history.future.length === 0} onClick={() => step(redo)}>
          <Redo2 className="size-5" strokeWidth={1.75} aria-hidden />
        </Button>
        <Button variant="secondary" size={wide ? "md" : "icon"} aria-label="Preview as a guest" icon={<Eye className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setPreviewOpen(true)}>
          {wide ? "Preview as guest" : null}
        </Button>
        <Button className="ml-1" onClick={onDone}>
          Done
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 max-md:flex-col">
        {/* The card is always in view: the open sheet takes the room below it, and it grows back when the sheet closes. */}
        <section aria-label="Your card, live" className="grid min-h-0 min-w-0 flex-1 place-items-center p-4 transition-[padding] duration-(--duration-sheet) ease-sheet [container-type:size] md:p-8" style={!wide && current ? { marginBottom: `calc(${LIVE_SHEET_HEIGHT} + var(--kb, 0px))` } : undefined}>
          <div className="w-[min(100cqw,56.25cqh)]">
            <LiveCardParts card={draft} active={group} onPick={setGroup} />
          </div>
        </section>

        {wide ? (
          <aside aria-label="Card options" className="mb-4 mr-4 flex w-[25rem] shrink-0 flex-col overflow-hidden rounded-xl bg-surface shadow-rest">
            {current ? (
              <>
                <div className="flex shrink-0 items-center gap-1 px-3 pt-4">
                  <Button variant="ghost" size="icon" aria-label="All options" className="rounded-full" onClick={() => setGroup(null)}>
                    <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />
                  </Button>
                  <h2 className="font-ceremony text-heading">{current.label}</h2>
                </div>
                <div key={current.id} className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-2 transition-[opacity,translate] duration-(--duration-slow) ease-(--ease-out) starting:translate-x-4 starting:opacity-0">
                  {current.hint ? <p className="mb-5 text-label text-text-muted">{current.hint}</p> : null}
                  {fields}
                  {current ? <NextPanel group={current} draft={draft} onGo={setGroup} /> : null}
                </div>
              </>
            ) : (
              <ul aria-label="Options" className="min-h-0 flex-1 overflow-y-auto p-3">
                {GROUPS.map((g) => (
                  <li key={g.id}>
                    <button type="button" onClick={() => setGroup(g.id)} className="group flex min-h-16 w-full items-center gap-4 rounded-md px-3 text-left transition-colors duration-(--duration-fast) hover:bg-sunken">
                      <g.icon className="size-5 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden />
                      <span className="grid min-w-0 flex-1">
                        <span className="font-semibold">{g.label}</span>
                        <span className={cn("truncate text-label", wrongGroup === g.id ? "font-semibold text-danger" : "text-text-muted")}>{g.needs?.(draft) ? "Still needs your words" : g.summary(draft)}</span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-text-muted transition-transform duration-(--duration-base) group-hover:translate-x-0.5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        ) : (
          <>
            <nav aria-label="Card options" className="flex shrink-0 gap-1 overflow-x-auto bg-surface px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-sheet [scrollbar-width:none]" hidden={Boolean(current)}>
              {GROUPS.map((g) => (
                <button key={g.id} type="button" onClick={() => setGroup(g.id)} className={cn("grid min-h-14 min-w-[4.6rem] shrink-0 content-center justify-items-center gap-1 rounded-md text-label font-semibold transition-[background-color,scale] duration-(--duration-fast) active:scale-95 active:bg-sunken", wrongGroup === g.id && "text-danger")}>
                  <g.icon className="size-5" strokeWidth={1.75} aria-hidden />
                  {g.label}
                </button>
              ))}
            </nav>
            <LiveSheet open={Boolean(current)} onOpenChange={(open) => !open && setGroup(null)} title={sheet?.label ?? ""} description={sheet?.hint}>
              {fields}
              {sheet ? <NextPanel group={sheet} draft={draft} onGo={setGroup} /> : null}
            </LiveSheet>
          </>
        )}
      </div>

      <GuestPreview eventId={id} card={draft} open={previewOpen} onOpenChange={setPreviewOpen} onKeep={(opening) => set("opening", opening)} />
    </div>
  );
}

const groupWithError = (errors: Partial<Record<string, string>>) => GROUPS.find((g) => g.fields.some((field) => errors[field]))?.id;

/** Walks the panels in order. The count shows how many panels no longer hold sample text. */
function NextPanel({ group, draft, onGo }: { group: (typeof GROUPS)[number]; draft: Card; onGo: (id: GroupId) => void }) {
  const next = GROUPS[GROUPS.indexOf(group) + 1];
  const ready = GROUPS.filter((g) => !g.needs?.(draft)).length;
  return (
    <div className="mt-6 grid gap-3 border-t border-border pt-4">
      <p className="text-label text-text-muted">
        {ready} of {GROUPS.length} ready
      </p>
      {next ? <Button variant="secondary" onClick={() => onGo(next.id)}>Next: {next.label}</Button> : null}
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
  const line = "flex items-center gap-1.5 whitespace-nowrap";
  return (
    <div aria-live="polite" className="text-label text-text-muted">
      {status === "saved" ? (
        <span className={line}>
          <Check className="size-4 shrink-0 text-success" aria-hidden /> Saved
        </span>
      ) : status === "saving" ? (
        <span className={line}>
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden /> Saving…
        </span>
      ) : status === "invalid" ? (
        <span className={cn(line, "font-semibold text-warning")}>
          <AlertTriangle className="size-4 shrink-0" aria-hidden /> Not saved yet
        </span>
      ) : (
        <button type="button" onClick={onRetry} className={cn(line, "min-h-11 font-semibold text-danger underline")}>
          <AlertTriangle className="size-4 shrink-0" aria-hidden /> Try saving again
        </button>
      )}
    </div>
  );
}

/**
 * The first contact guests can call defaults to the first name on the card. It follows that name while
 * the host has not typed a different one (empty, the sample "BINURI", or the previous first name).
 */
function withContactName(card: Card, name1: string, previous = name1): Card {
  const [first, ...rest] = card.rsvpContacts;
  // Whose birthday it is may be five years old, so the number to call never takes their name.
  if (!first || occasionOf(card) === "birthday") return card;
  const current = first.name.trim().toUpperCase();
  const follows = current === "" || current === defaultCard(card.preset).rsvpContacts[0]?.name.toUpperCase() || current === previous.trim().toUpperCase();
  if (!follows || first.name === name1) return card;
  return { ...card, rsvpContacts: [{ ...first, name: name1 }, ...rest] };
}
