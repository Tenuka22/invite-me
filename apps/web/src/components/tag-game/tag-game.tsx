import type { Side } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { MAX_RUNNERS, type Runner, type TagScore, plannerWin, runnerCounts, runnersFor, tagScore } from "@invite-me/api/invites/tag-game";
import { Button, Skeleton, buttonStyles } from "@invite-me/ui/components";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Copy, Play, RotateCcw, Share2, UserPlus } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { canNativeShare } from "@/components/guest-share";
import { PartnerDialog } from "@/components/partner-dialog";
import { PersonAvatar, faceImage } from "@/components/person-avatar";
import { type Couple, peopleCount } from "@/lib/guest-labels";
import { orpc } from "@/utils/orpc";

import { Arena, type ArenaHandle, type ArenaState, type Arrival } from "./arena";
import { resultLine, shareText } from "./words";

const SIDES = [1, 2] as const;
const HEADLINE = "text-balance font-ceremony text-[clamp(2.25rem,9vw,4.5rem)] leading-[0.9] tracking-[-0.025em] lg:text-[clamp(3rem,5vw,5rem)]";

/** Families on a side who said yes while the page was open. */
function useArrivals(parties: readonly PartyView[]) {
  const seen = useRef<Map<string, number> | null>(null);
  const [arrivals, setArrivals] = useState<readonly Arrival[]>([]);
  useEffect(() => {
    const coming = new Map(parties.filter((p) => p.rsvp === "yes" && !p.revoked && p.side).map((p) => [p.id, p.confirmedSeats]));
    const before = seen.current;
    seen.current = coming;
    if (!before) return;
    const fresh = parties
      .filter((p) => (coming.get(p.id) ?? 0) > (before.get(p.id) ?? 0))
      .map((p) => ({ partyId: p.id, text: `${p.displayName}, ${coming.get(p.id)} coming` }));
    if (fresh.length > 0) setArrivals((all) => [...all, ...fresh]);
  }, [parties]);
  return arrivals;
}

/** The game between the couple's two sides: the score, the leaf they chase each other on, and the result. */
export function TagGame({ eventId, couple, title, parties }: { eventId: string; couple: Couple; title: string; parties: readonly PartyView[] }) {
  const queryClient = useQueryClient();
  const people = useQuery({ ...orpc.partners.list.queryOptions({ input: { eventId } }), refetchInterval: 60_000 });
  const chooseSide = useMutation(
    orpc.partners.chooseSide.mutationOptions({
      onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: orpc.partners.key() }), queryClient.invalidateQueries({ queryKey: orpc.parties.key() })]),
      onError: (error) => toast.error("Couldn't save your side", { description: error.message }),
    }),
  );
  const still = useReducedMotion() ?? false;
  const arena = useRef<ArenaHandle>(null);
  const [state, setState] = useState<ArenaState>({ phase: "ready", free: [0, 0], replaying: false });
  const [caught, setCaught] = useState<[string, string] | null>(null);
  const [inviting, setInviting] = useState(false);
  const rounds = useRef(0);

  const you = people.data?.find((p) => p.you);
  const mine: Side = you?.side ?? 1;
  const alone = people.data?.length === 1;
  // Ask only while there is still a place to take: a parent who helps out is neither of the two.
  const asking = !!you && !you.side && !you.planner && !SIDES.every((side) => people.data!.some((p) => p.side === side));

  const names = couple.map((name) => `${name}'s side`) as [string, string];
  const score = useMemo(() => tagScore(parties), [parties]);
  const arrivals = useArrivals(parties);
  const runners = useMemo<Runner[]>(
    () =>
      asking
        ? // Before anyone has a side, the couple stand on the leaf themselves.
          SIDES.map((side) => ({ id: `couple-${side}`, partyId: "", name: couple[side - 1]!, side }))
        : runnersFor(parties, new Set(arrivals.map((a) => a.partyId))),
    [asking, parties, arrivals, couple[0], couple[1]],
  );

  const active = parties.filter((p) => !p.revoked);
  const unassigned = active.filter((p) => !p.side);
  const playable = !asking && score.winner !== null;
  const over = playable && state.phase === "over" && !state.replaying;
  const running = playable && state.phase === "run";
  const shown = runnerCounts(score);
  const capped = Math.max(score.one, score.two) > MAX_RUNNERS;
  const empty = playable && (score.one === 0 ? 1 : score.two === 0 ? 2 : null);

  const champion = plannerWin(people.data ?? [], parties);

  function start() {
    // The sides take turns to carry the leaf first, starting with yours.
    const first: Side = rounds.current++ % 2 === 0 ? mine : mine === 1 ? 2 : 1;
    setCaught(null);
    arena.current?.start(first);
  }

  async function share() {
    const text = shareText(score, names, title);
    try {
      if (canNativeShare()) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast.success("Result copied", { description: "Paste it into your family chat." });
      }
    } catch (error) {
      // Closing the share sheet is not an error.
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Couldn't share the result");
    }
  }

  if (champion) {
    return (
      <section aria-labelledby="planner-wins" className="grid justify-items-center gap-6 rounded-xl bg-young px-6 py-12 text-center md:py-20">
        <PersonAvatar name={champion} size={160} />
        <h1 id="planner-wins" className={cn(HEADLINE, "[animation:letter-rise_700ms_var(--ease-out)_backwards]")}>
          {champion} wins
        </h1>
        <p className="max-w-[44ch] text-lead">
          {couple[0]} and {couple[1]} haven't added a single guest. {champion} brought all {active.length} {active.length === 1 ? "family" : "families"}, so the leaf is the planner's.
        </p>
        <Link to="/invitations/$id" params={{ id: eventId }} className={buttonStyles({ variant: "secondary", size: "lg" })}>
          Back to the invitation
        </Link>
      </section>
    );
  }

  const headline = asking ? "Which of you are you?" : score.winner === null ? "Nobody is on the leaf yet" : over ? resultLine(score, names) : "Whose side is bigger?";

  return (
    <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:grid-rows-[auto_1fr]">
      <header className="grid content-start gap-4 lg:col-start-2 lg:row-start-1">
        <h1 key={headline} className={cn(HEADLINE, over && "animate-none [animation:letter-rise_700ms_var(--ease-out)_backwards]")}>
          {headline}
        </h1>
        {asking ? (
          <div className="grid grid-cols-2 gap-3">
            {SIDES.map((side) => (
              <Button
                key={side}
                variant="secondary"
                className="h-auto min-w-0 flex-col gap-2 whitespace-normal py-4"
                loading={chooseSide.isPending && chooseSide.variables?.side === side}
                disabled={chooseSide.isPending}
                onClick={() => chooseSide.mutate({ eventId, side })}
              >
                <img src={faceImage(couple[side - 1]!, side)} alt="" className="size-16" />
                <span className="break-words text-lead font-bold">I'm {couple[side - 1]}</span>
              </Button>
            ))}
          </div>
        ) : (
          <Score couple={couple} score={score} you={you?.side ?? null} running={running ? state.free : null} over={over} />
        )}
      </header>

      <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <div className="mx-auto w-full max-w-[max(15rem,calc((100dvh-24rem)*0.907))] lg:max-w-[calc((100dvh-13.5rem)*0.907)]">
          <Arena
            ref={arena}
            runners={runners}
            arrivals={arrivals}
            side={mine}
            still={still}
            onState={setState}
            onTag={(by, them) => setCaught([by.name, them.name])}
            label={
              playable
                ? `The leaf, with ${peopleCount(score.one)} from ${names[0]} and ${peopleCount(score.two)} from ${names[1]}. During a chase the arrow keys lead ${names[mine - 1]} and W A S D lead the other side.`
                : "The leaf where the two sides play tag"
            }
          >
            {playable && state.phase === "ready" && !still ? (
              <div className="absolute inset-x-0 bottom-0 grid justify-center">
                <Button size="lg" className="shadow-overlay" icon={<Play className="size-5" strokeWidth={2} aria-hidden />} onClick={start}>
                  Start the chase
                </Button>
              </div>
            ) : null}
            {state.replaying ? <p className="pointer-events-none absolute left-0 top-0 rounded-md bg-betel px-3 py-1 text-label font-bold">Replay</p> : null}
          </Arena>
        </div>
      </div>

      <div className="grid content-start gap-5 lg:col-start-2 lg:row-start-2">
        {playable ? (
          <div className="grid gap-3">
            {over ? (
              <div className="flex flex-wrap gap-2">
                <Button size="lg" className="max-sm:w-full" icon={canNativeShare() ? <Share2 className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />} onClick={() => void share()}>
                  {canNativeShare() ? "Share the result" : "Copy the result"}
                </Button>
                {still ? null : (
                  <>
                    <Button variant="secondary" size="lg" className="max-sm:flex-1" icon={<RotateCcw className="size-5 shrink-0" aria-hidden />} onClick={() => arena.current?.replay()}>
                      Watch again
                    </Button>
                    <Button variant="secondary" size="lg" className="max-sm:flex-1" icon={<Play className="size-5" aria-hidden />} onClick={start}>
                      Play again
                    </Button>
                  </>
                )}
              </div>
            ) : null}
            {running ? (
              <>
                {empty ? (
                  <p className="text-body font-semibold">With nobody to chase, {names[2 - empty]} takes a lap of honour.</p>
                ) : (
                  <>
                    <p className="text-body font-semibold">
                      <span className="pointer-coarse:hidden">Move the mouse over the leaf, or use the arrow keys, to lead {names[mine - 1]}.</span>
                      <span className="hidden pointer-coarse:inline">Drag on the leaf to lead {names[mine - 1]}. A second finger leads the other side.</span>
                    </p>
                    <p className="min-h-6 text-body text-text-muted">{caught ? `${caught[0]} caught ${caught[1]}.` : "Whoever holds the leaf is it."}</p>
                  </>
                )}
                <Button variant="secondary" className="justify-self-start" onClick={() => arena.current?.skip()}>
                  Skip to the result
                </Button>
              </>
            ) : null}
            <p className="max-w-[48ch] text-body text-text-muted">The side with more people coming always wins; how you play only changes the chase.</p>
          </div>
        ) : null}

        {asking ? <p className="max-w-[48ch] text-body text-text-muted">The guests you added go on your side. When two of you manage this, the other one gets the other side.</p> : null}

        <ul className="divide-y divide-border border-y border-border empty:hidden">
          {!asking && score.winner === null ? (
            <Note action={<GuestsLink eventId={eventId}>Open the guest list</GuestsLink>}>Faces run in as soon as a guest on either side says yes.</Note>
          ) : null}
          {empty ? <Note>Nobody on {names[empty - 1]} has said yes yet, so {names[2 - empty]} has the leaf to itself.</Note> : null}
          {unassigned.length > 0 && !asking ? (
            <Note action={<GuestsLink eventId={eventId}>Set their side</GuestsLink>}>
              {unassigned.length === 1 ? "1 guest has" : `${unassigned.length} guests have`} no side yet
              {score.unassigned > 0 ? `, so ${peopleCount(score.unassigned)} coming ${score.unassigned === 1 ? "counts" : "count"} for neither` : ""}.
            </Note>
          ) : null}
          {capped && playable ? (
            <Note>
              The leaf has room for {MAX_RUNNERS} faces a side, so it shows {shown[0]} for {names[0]} and {shown[1]} for {names[1]}. The numbers are the real ones.
            </Note>
          ) : null}
          {alone && !you?.planner ? (
            <Note
              action={
                <Button variant="secondary" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setInviting(true)}>
                  Invite your partner
                </Button>
              }
            >
              Only you manage this invitation. Let your partner in to play the other side.
            </Note>
          ) : null}
        </ul>
      </div>

      <p aria-live="polite" className="sr-only">
        {over ? headline : (arrivals.at(-1)?.text ?? "")}
      </p>
      <PartnerDialog eventId={eventId} title={title} open={inviting} onOpenChange={setInviting} />
    </div>
  );
}

/** Both sides' counts. The winner's half turns young leaf green once the round is over. */
function Score({ couple, score, you, running, over }: { couple: Couple; score: TagScore; you: Side | null; running: [number, number] | null; over: boolean }) {
  return (
    <dl className="grid grid-cols-2 border-t border-border">
      {SIDES.map((side) => (
        <div key={side} className={cn("grid content-start gap-1 px-2 py-2 sm:px-3", side === 2 && "justify-items-end text-right", over && score.winner === side && "bg-young")}>
          <dt className={cn("flex min-h-11 min-w-0 items-center gap-2 font-bold", side === 2 && "flex-row-reverse")}>
            <img src={faceImage(couple[side - 1]!, side)} alt="" className="size-9 shrink-0" />
            <span className="min-w-0 break-words leading-tight">
              {couple[side - 1]}'s side
              {you === side ? <span className="block text-label font-medium text-text-muted">yours</span> : null}
            </span>
          </dt>
          <dd className="font-ceremony text-[clamp(3.25rem,15vw,7rem)] leading-[0.82] tracking-[-0.03em]">
            <AnimatedNumber value={side === 1 ? score.one : score.two} duration={0.7} />
          </dd>
          <dd className="text-label font-semibold text-text-muted">{running ? `${running[side - 1]} still running` : "coming"}</dd>
        </div>
      ))}
    </dl>
  );
}

function Note({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <p className="min-w-0 max-w-[44ch] flex-1 basis-56 text-body">{children}</p>
      {action}
    </li>
  );
}

function GuestsLink({ eventId, children }: { eventId: string; children: ReactNode }) {
  return (
    <Link to="/invitations/$id/guests" params={{ id: eventId }} className={buttonStyles({ variant: "secondary" })}>
      {children}
    </Link>
  );
}

/** Stands in while the invitation and its guests load. */
export function TagGameSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading the game" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-12">
      <div className="grid content-start gap-4 lg:order-2">
        <Skeleton className="h-12 w-4/5" />
        <Skeleton className="h-36 w-full" />
      </div>
      <Skeleton className="mx-auto aspect-[0.907] w-full max-w-md" />
    </div>
  );
}
