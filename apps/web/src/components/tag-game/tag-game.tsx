import type { Side } from "@invite-me/api/invites/party";
import type { PartyView } from "@invite-me/api/invites/store";
import { MAX_RUNNERS, type Runner, type TagScore, plannerWin, runnerCounts, runnersFor, tagScore } from "@invite-me/api/invites/tag-game";
import { Button, Skeleton, buttonStyles } from "@invite-me/ui/components";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Copy, Crown, Play, RotateCcw, Share2, UserPlus } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { Leaf, type LeafState } from "@/components/betel";
import { canNativeShare } from "@/components/guest-share";
import { PartnerDialog } from "@/components/partner-dialog";
import { PersonAvatar, faceImage } from "@/components/person-avatar";
import { type Couple, peopleCount } from "@/lib/guest-labels";
import { orpc } from "@/utils/orpc";

import { Arena, type ArenaHandle, type ArenaState, type Arrival } from "./arena";
import { resultLine, shareText } from "./words";

const SIDES = [1, 2] as const;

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
      asking || score.winner === null
        ? // Before anyone has a side, or has said yes, the couple stand on the leaf themselves.
          SIDES.map((side) => ({ id: `couple-${side}`, partyId: "", name: couple[side - 1]!, side }))
        : runnersFor(parties, new Set(arrivals.map((a) => a.partyId))),
    [asking, score.winner, parties, arrivals, couple[0], couple[1]],
  );

  const active = parties.filter((p) => !p.revoked);
  const unassigned = active.filter((p) => !p.side);
  const playable = !asking && score.winner !== null;
  const shown = runnerCounts(score);
  const capped = Math.max(score.one, score.two) > MAX_RUNNERS;
  const empty = playable && (score.one === 0 ? 1 : score.two === 0 ? 2 : null);

  /** The planner's name when nobody but the planner has added a guest: then the crown is theirs, whatever the chase says. */
  const champion = plannerWin(people.data ?? [], parties);
  /** With nobody coming yet the couple run a round themselves, so there is always a chase to have. */
  const warmUp = !asking && score.winner === null;
  const canRun = playable || warmUp;
  const running = canRun && state.phase === "run";
  const over = canRun && state.phase === "over" && !state.replaying;
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (count === null) return;
    const timer = setTimeout(() => {
      if (count > 1) return setCount(count - 1);
      setCount(null);
      start();
    }, 650);
    return () => clearTimeout(timer);
    // `start` reads the latest side when it is called; only the count drives the clock.
  }, [count]);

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

  const headline = asking
    ? "Which of you are you?"
    : over && playable
      ? resultLine(score, names)
      : champion
        ? `${champion} is winning`
        : warmUp
          ? over
            ? "Good warm-up"
            : `${couple[0]} against ${couple[1]}`
          : "Whose side is bigger?";
  const line = champion && !over
    ? `${couple[0]} and ${couple[1]} haven't added a guest yet. Add one and take the leaf back.`
    : warmUp
      ? "A practice round, until your guests say yes and join in."
      : over
        ? "The side with more people coming always wins."
        : null;

  return (
    // Always the dark table, whatever the app wears: it is a game board.
    <div className="dark relative grid justify-items-center gap-x-8 gap-y-6 overflow-hidden rounded-xl bg-[#0e2c20] px-4 pb-8 pt-7 text-text shadow-raised sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:pt-8">
      {over ? <Shower winner={score.winner} /> : null}
      <div className="grid w-full content-center justify-items-center gap-7 lg:order-last">
      <header className="relative grid w-full justify-items-center gap-2 pt-4 text-center">
        {champion && !over ? (
          <span className="relative [animation:tag-cheer_1.1s_ease-in-out_infinite_alternate]">
            <PersonAvatar name={champion} size={76} />
            <Crown className="absolute -top-6 left-1/2 size-8 -translate-x-1/2 -rotate-6 fill-[#e3a21a] text-[#e3a21a]" strokeWidth={1.5} aria-hidden />
          </span>
        ) : null}
        <h2 key={headline} className="text-balance font-ceremony text-[clamp(2rem,6vw,2.75rem)] leading-[0.98] tracking-[-0.025em] [animation:letter-rise_700ms_var(--ease-out)_backwards]">
          {headline}
        </h2>
        {line ? <p className="max-w-[46ch] text-pretty text-text-muted">{line}</p> : null}
      </header>

      {asking ? (
        <div className="grid w-full max-w-lg grid-cols-2 gap-3">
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
        <Score couple={couple} score={score} you={you?.side ?? null} running={running && playable ? state.free : null} over={over} />
      )}

      {running ? (
        <div className="relative grid min-h-24 w-full content-start justify-items-center gap-3 text-center">
            <>
              <p key={caught?.join()} className="min-h-7 text-lead font-semibold [animation:letter-rise_350ms_var(--ease-out)_backwards]">
                {empty ? `With nobody to chase, ${names[2 - empty]} takes a lap of honour.` : caught ? `${caught[0]} caught ${caught[1]}!` : "Whoever holds the leaf is it. Run!"}
              </p>
              {empty ? null : (
                <p className="text-label text-text-muted">
                  <span className="pointer-coarse:hidden">Move the mouse over the leaf, or use the arrow keys, to lead {names[mine - 1]}.</span>
                  <span className="hidden pointer-coarse:inline">Drag on the leaf to lead {names[mine - 1]}. A second finger leads the other side.</span>
                </p>
              )}
              <Button variant="ghost" onClick={() => arena.current?.skip()}>
                Skip to the end
              </Button>
            </>
        </div>
      ) : null}
      </div>

      <div className="relative w-full max-w-[min(34rem,calc((100dvh-17rem)*0.907))]">
        <Arena
          ref={arena}
          runners={runners}
          arrivals={arrivals}
          side={mine}
          still={still}
          onState={setState}
          onTag={(by, them) => setCaught([by.name, them.name])}
          label={
            canRun
              ? `The leaf, with ${peopleCount(score.one)} from ${names[0]} and ${peopleCount(score.two)} from ${names[1]}. During a chase the arrow keys lead ${names[mine - 1]} and W A S D lead the other side.`
              : "The leaf where the two sides play tag"
          }
        >
          {count !== null ? (
            <p key={count} aria-live="assertive" className="pointer-events-none absolute inset-0 grid place-items-center font-ceremony text-[9rem] leading-none text-white [animation:tag-count_650ms_var(--ease-out)_both]">
              {count}
            </p>
          ) : null}
          {canRun && !running && !still && !state.replaying && count === null ? (
            <div className="absolute inset-x-0 top-[58%] grid justify-items-center">
              <div className="flex max-w-xs flex-wrap justify-center gap-2">
                <Button size="lg" icon={over ? <RotateCcw className="size-5 shrink-0" aria-hidden /> : <Play className="size-5" strokeWidth={2} aria-hidden />} onClick={() => setCount(3)}>
                  {over ? "Play again" : warmUp ? "Run a warm-up" : "Start the chase"}
                </Button>
                {over ? (
                  <>
                    <Button variant="secondary" size="lg" onClick={() => arena.current?.replay()}>
                      Watch again
                    </Button>
                    {playable ? (
                      <Button variant="secondary" size="lg" icon={canNativeShare() ? <Share2 className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />} onClick={() => void share()}>
                        {canNativeShare() ? "Share" : "Copy the result"}
                      </Button>
                    ) : null}
                  </>
                ) : null}
              </div>
            </div>
          ) : null}
          {state.replaying ? <p className="pointer-events-none absolute left-0 top-0 rounded-md bg-young px-3 py-1 text-label font-bold text-[#12392a]">Replay</p> : null}
        </Arena>
      </div>

      <ul className="relative order-last w-full divide-y lg:col-span-2 divide-border border-t border-border empty:hidden">
        {warmUp || champion ? <Note action={<GuestsLink eventId={eventId}>Open the guest list</GuestsLink>}>Everyone who says yes runs onto the leaf, on the side that invited them.</Note> : null}
        {empty && !champion ? <Note>Nobody on {names[empty - 1]} has said yes yet, so {names[2 - empty]} has the leaf to itself.</Note> : null}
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
        {asking ? <Note>The guests you added go on your side. When two of you manage this, the other one gets the other side.</Note> : null}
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

      <p aria-live="polite" className="sr-only">
        {over ? headline : (arrivals.at(-1)?.text ?? "")}
      </p>
      <PartnerDialog eventId={eventId} title={title} open={inviting} onOpenChange={setInviting} />
    </div>
  );
}

/** Leaves of the winner's colour come down over the whole board. */
function Shower({ winner }: { winner: TagScore["winner"] }) {
  const leaf: LeafState = winner === 2 ? "maybe" : "coming";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-1 overflow-hidden motion-reduce:hidden">
      {Array.from({ length: 22 }, (_, i) => (
        <span key={i} className="absolute -top-20 w-9 [animation:tag-fall_var(--t)_linear_var(--w)_both]" style={{ left: `${(i * 37) % 100}%`, "--t": `${2.4 + ((i * 7) % 10) / 6}s`, "--w": `${((i * 13) % 12) / 9}s`, "--turn": `${i % 2 ? 320 : -260}deg` } as CSSProperties}>
          <Leaf state={leaf} className="w-full" />
        </span>
      ))}
    </div>
  );
}

/** A tug of war: each side's face, its number, and the leaf pulled towards whoever has more people coming. */
function Score({ couple, score, you, running, over }: { couple: Couple; score: TagScore; you: Side | null; running: [number, number] | null; over: boolean }) {
  const total = score.one + score.two;
  // Never quite to the end, so both faces keep a hold.
  const share = total ? 8 + (score.one / total) * 84 : 50;
  return (
    <div className="grid w-full max-w-2xl gap-4">
      <dl className="grid grid-cols-2">
        {SIDES.map((side) => {
          const ahead = score.winner === side;
          return (
            <div key={side} className={cn("flex min-w-0 items-center gap-3 sm:gap-4", side === 2 && "flex-row-reverse text-right")}>
              <img
                src={faceImage(couple[side - 1]!, side)}
                alt=""
                className={cn("size-14 shrink-0 sm:size-18", over && ahead ? "[animation:tag-cheer_420ms_ease-in-out_infinite_alternate]" : "[animation:tag-idle_2.6s_ease-in-out_infinite_alternate]")}
                style={side === 2 ? { animationDelay: "-1.3s" } : undefined}
              />
              <div className="grid min-w-0">
                <dt className="truncate font-bold">
                  {couple[side - 1]}
                  {you === side ? <span className="font-normal text-text-muted"> (you)</span> : null}
                </dt>
                <dd className="font-ceremony text-[clamp(2.5rem,9vw,4rem)] leading-[0.9] tracking-[-0.03em]">
                  <AnimatedNumber value={side === 1 ? score.one : score.two} duration={0.7} startOnView={false} />
                </dd>
                <dd className="text-label text-text-muted">{running ? `${running[side - 1]} still running` : "coming"}</dd>
              </div>
            </div>
          );
        })}
      </dl>
      <div aria-hidden className="relative h-4 rounded-full bg-[#e3a21a]">
        <span className="absolute inset-y-0 left-0 rounded-full bg-[#cfe08a] transition-[width] duration-1000 ease-(--ease-out)" style={{ width: `${share}%` }} />
        <span className="absolute top-1/2 w-8 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-1000 ease-(--ease-out)" style={{ left: `${share}%` }}>
          <Leaf state="coming" className="w-full [animation:tag-tug_900ms_ease-in-out_infinite_alternate]" />
        </span>
      </div>
    </div>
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
    <div role="status" aria-busy="true" aria-label="Loading the game" className="dark grid justify-items-center gap-6 rounded-xl bg-[#0e2c20] px-4 py-9">
      <Skeleton className="h-12 w-72 max-w-full" />
      <Skeleton className="h-20 w-full max-w-2xl" />
      <Skeleton className="aspect-[0.907] w-full max-w-md" />
    </div>
  );
}
