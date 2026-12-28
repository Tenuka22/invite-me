import type { Card } from "@invite-me/api/invites/card";
import { SPRING_PANEL } from "@invite-me/ui/lib/ease";
import { cn } from "@invite-me/ui/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type MotionValue, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { type KeyboardEvent, useEffect, useRef } from "react";

import { InvitationThumb } from "@/components/invitation-thumb";
import { Tilt } from "@/components/tilt";

/** Cards drawn either side of the one in front. */
const NEAR = 3;
/** More cards than this and the dots under them are too small to press. */
const DOTS = 14;
/** From this many cards the row goes round, so there is always one on either side. */
const LOOP_FROM = 4;
/** The shorter way round from one card to another; `round` is 0 for a row with ends. */
const away = (from: number, round: number) => (round === 0 ? from : from - Math.round(from / round) * round);

export type StageItem = { id: string; label: string; card: Card; /** Lets the card glide to the page it opens. */ transition?: string };

/** A row of cards on one stage. Swipe, drag, press one, or use the arrow keys. Pressing the one in front opens it. */
export function CardStage({ items, at, onShow, onOpen }: { items: readonly StageItem[]; at: number; onShow: (index: number) => void; onOpen: (index: number) => void }) {
  const still = useReducedMotion();
  /** Where the stage stands, in cards: 1.5 is halfway between the second and the third. */
  const position = useMotionValue(at);
  const start = useRef(0);
  const dragged = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  const round = items.length >= LOOP_FROM ? items.length : 0;
  const near = round ? Math.min(NEAR, Math.floor((round - 1) / 2)) : NEAR;

  useEffect(() => {
    const to = position.get() + away(at - position.get(), round);
    if (still) {
      position.set(to);
      return;
    }
    const move = animate(position, to, SPRING_PANEL);
    return () => move.stop();
  }, [at, position, round, still]);

  const show = (index: number) => {
    const next = round ? ((index % round) + round) % round : Math.min(items.length - 1, Math.max(0, index));
    // Let go near where it was: nothing changes, so nothing above would bring it back.
    if (next === at) animate(position, position.get() + away(at - position.get(), round), SPRING_PANEL);
    else onShow(next);
  };
  function onKeyDown(event: KeyboardEvent) {
    const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    show(at + by);
  }
  const width = () => stage.current?.querySelector<HTMLElement>("[data-card]")?.offsetWidth ?? 220;

  return (
    <div className="grid gap-3">
      <div className="relative">
        <motion.div
          ref={stage}
          role="group"
          aria-roledescription="carousel"
          aria-label={`${items[at]!.label}, ${at + 1} of ${items.length}`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPanStart={() => {
            start.current = position.get();
            dragged.current = true;
          }}
          onPan={(_, info) => position.set(start.current - info.offset.x / (width() * 0.85))}
          onPanEnd={(_, info) => {
            show(Math.round(position.get() - info.velocity.x / 1400));
            // The click that ends a drag comes right after it.
            setTimeout(() => (dragged.current = false), 0);
          }}
          className="relative h-[clamp(19rem,46svh,30rem)] touch-pan-y cursor-grab select-none rounded-xl outline-current outline-offset-4 active:cursor-grabbing"
        >
          {items.map((item, i) =>
            Math.abs(away(i - at, round)) > near + 1 ? null : (
              <StageCard
                key={item.id}
                item={item}
                index={i}
                round={round}
                near={near}
                position={position}
                front={i === at}
                onPress={() => {
                  if (dragged.current) return;
                  if (i === at) onOpen(i);
                  else show(i);
                }}
              />
            ),
          )}
        </motion.div>
        {items.length > 1 ? (
          <>
            <Step side="left" disabled={!round && at === 0} onClick={() => show(at - 1)} />
            <Step side="right" disabled={!round && at === items.length - 1} onClick={() => show(at + 1)} />
          </>
        ) : null}
      </div>
      {items.length > 1 && items.length <= DOTS ? (
        <div className="flex justify-center">
          {items.map((item, i) => (
            <button key={item.id} type="button" aria-label={`Show ${item.label}`} aria-current={i === at} onClick={() => show(i)} className="grid h-8 min-w-5 place-items-center px-1 sm:min-w-6">
              <span className={cn("block h-2 rounded-full bg-current transition-[width,opacity] duration-(--duration-slow)", i === at ? "w-6" : "w-2 opacity-40")} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** One card on the stage. It turns, sinks and steps back as it leaves the front. */
function StageCard({ item, index, round, near, position, front, onPress }: { item: StageItem; index: number; /** How many cards go round, or 0. */ round: number; /** Cards drawn either side; the next one out waits unseen to glide in. */ near: number; position: MotionValue<number>; front: boolean; onPress: () => void }) {
  const off = useTransform(position, (p) => away(index - p, round));
  const x = useTransform(off, (d) => `${Math.sign(d) * (1 - Math.pow(0.8, Math.abs(d))) * 390}%`);
  const scale = useTransform(off, (d) => Math.max(0.55, 1 - Math.abs(d) * 0.17));
  const rotate = useTransform(off, (d) => Math.max(-3, Math.min(3, d)) * 3.5);
  const y = useTransform(off, (d) => Math.min(3, Math.abs(d)) * 14);
  const zIndex = useTransform(off, (d) => 20 - Math.round(Math.abs(d) * 2));
  // A card is drawn only as far out as `near`; past it, it fades, so none pops in or out at the edge.
  const opacity = useTransform(off, (d) => Math.min(1, Math.max(0, near + 1 - Math.abs(d))));
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      <motion.button
        type="button"
        data-card
        tabIndex={-1}
        aria-label={front ? `Open ${item.label}` : `Show ${item.label}`}
        onClick={onPress}
        style={{ x, y, scale, rotate, zIndex, opacity, viewTransitionName: front ? item.transition : undefined }}
        className="pointer-events-auto relative aspect-[9/16] h-full max-h-full cursor-[inherit] rounded-sm"
      >
        <Tilt active={front}>
          <InvitationThumb card={item.card} size="md" className="w-full" />
        </Tilt>
      </motion.button>
    </div>
  );
}

function Step({ side, disabled, onClick }: { side: "left" | "right"; disabled: boolean; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={side === "left" ? "Previous card" : "Next card"}
      disabled={disabled}
      onClick={onClick}
      className={cn("absolute top-1/2 z-30 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-surface text-text shadow-raised transition-[scale,opacity] duration-(--duration-fast) active:scale-90 disabled:opacity-0 max-md:hidden", side === "left" ? "left-0" : "right-0")}
    >
      <Icon className="size-6" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
