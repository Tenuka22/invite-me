import { PRESETS as PRESET_IDS, type PresetId } from "@invite-me/api/invites/card";
import { buttonStyles } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { type PanInfo, animate, motion, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { InvitationThumb } from "@/components/invitation-thumb";
import { PRESETS } from "@/presets";
import { sampleCard } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";

const COUNT = PRESET_IDS.length;
const HALF = Math.floor(COUNT / 2);
/** Degrees between two cards of the fan, whose pivot lies 4.3 card heights below their top edge. */
const STEP = 8.6;
const PIVOT = "calc(var(--card) * 16 / 9 * 4.3)";
/** How long each card stands in the middle before the next one comes. */
const DWELL = 3600;
const SPRING = { type: "spring", stiffness: 120, damping: 20 } as const;

const mod = (n: number) => ((n % COUNT) + COUNT) % COUNT;

function FanCard({ id, offset, onPick }: { id: PresetId; offset: number; onPick: () => void }) {
  const last = useRef(offset);
  // A card that leaves one end comes back at the other: it is out of sight there, so it moves at once.
  const wraps = Math.abs(offset - last.current) > HALF;
  useEffect(() => {
    last.current = offset;
  }, [offset]);
  const active = offset === 0;
  return (
    <motion.li
      aria-hidden={!active}
      className="absolute left-1/2 top-(--top) -ml-[calc(var(--card)/2)] w-(--card)"
      style={{ transformOrigin: `50% ${PIVOT}`, zIndex: COUNT - Math.abs(offset) }}
      initial={false}
      animate={{ rotate: offset * STEP, opacity: Math.abs(offset) >= HALF ? 0 : 1 }}
      transition={wraps ? { duration: 0 } : SPRING}
    >
      <motion.div initial={false} animate={{ scale: active ? 1 : 0.86 }} transition={SPRING}>
        <Link
          to="/designs/$preset"
          params={{ preset: id }}
          draggable={false}
          tabIndex={active ? undefined : -1}
          aria-label={`Open ${PRESETS[id].name}`}
          className="group block"
          onClick={(event) => {
            if (active) return;
            event.preventDefault();
            onPick();
          }}
        >
          <InvitationThumb card={sampleCard(id)} size="lg" className="w-full" />
        </Link>
      </motion.div>
    </motion.li>
  );
}

/**
 * Every design, held like a hand of cards. The fan turns by itself while it is on screen and nobody is
 * using it; drag it, press a card or use the arrows to turn it by hand.
 */
export function DesignCarousel() {
  const stage = useRef<HTMLDivElement>(null);
  const seen = useInView(stage, { amount: 0.4 });
  const still = useReducedMotion();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const dragged = useRef(false);
  const fan = useMotionValue(0);
  const id = PRESET_IDS[active]!;
  const turns = playing && !still;

  const go = (steps: number) => setActive((now) => mod(now + steps));

  useEffect(() => {
    if (!turns || !seen || held) return;
    const timer = window.setTimeout(() => setActive((now) => mod(now + 1)), DWELL);
    return () => window.clearTimeout(timer);
  }, [turns, seen, held, active]);

  const cardWidth = () => stage.current?.querySelector("li")?.offsetWidth || 1;
  const onPan = (_event: PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 6) dragged.current = true;
    fan.set((info.offset.x / cardWidth()) * STEP);
  };
  const onPanEnd = (_event: PointerEvent, info: PanInfo) => {
    const steps = Math.round(-(info.offset.x + info.velocity.x * 0.12) / cardWidth());
    go(Math.max(-3, Math.min(3, steps)));
    animate(fan, 0, still ? { duration: 0 } : SPRING);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    go(event.key === "ArrowLeft" ? -1 : 1);
  };

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Invitation designs"
      onKeyDown={onKeyDown}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <motion.div
        ref={stage}
        className="relative h-[calc(var(--card)*16/9+7rem)] cursor-grab touch-pan-y select-none overflow-hidden [--card:min(58vw,17.5rem,28svh)] [--top:2.75rem] active:cursor-grabbing"
        onPanStart={() => setHeld(true)}
        onPan={onPan}
        onPanEnd={onPanEnd}
        onPointerDownCapture={() => {
          dragged.current = false;
        }}
        // The end of a drag is not a press on the card under it.
        onClickCapture={(event) => {
          if (!dragged.current) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <div aria-hidden className="absolute inset-x-0 bottom-0 top-[38%] transition-colors duration-700" style={{ backgroundColor: fieldFor(id) }} />
        <motion.ul className="absolute inset-0" style={{ rotate: fan, transformOrigin: `50% calc(var(--top) + ${PIVOT})` }}>
          {PRESET_IDS.map((other, i) => {
            const offset = mod(i - active + HALF) - HALF;
            return <FanCard key={other} id={other} offset={offset} onPick={() => go(offset)} />;
          })}
        </motion.ul>
      </motion.div>

      <div className="mx-auto grid w-full max-w-(--content-max) gap-6 px-(--gutter) pt-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div aria-live={turns && !held ? "off" : "polite"} className="min-h-28 md:min-h-24">
          <motion.div key={id} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.28 }}>
            <h3 className="font-ceremony text-display leading-none md:text-display-lg md:leading-none">{PRESETS[id].name}</h3>
            <p className="mt-2 max-w-[52ch] text-pretty text-lead text-text-muted">{PRESETS[id].blurb}</p>
          </motion.div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label="Previous design" onClick={() => go(-1)} className={buttonStyles({ variant: "secondary", size: "icon" })}>
            <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
          <button type="button" aria-label="Next design" onClick={() => go(1)} className={buttonStyles({ variant: "secondary", size: "icon" })}>
            <ArrowRight className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
          {still ? null : (
            <button type="button" aria-label={playing ? "Stop turning the cards" : "Turn the cards"} onClick={() => setPlaying((on) => !on)} className={buttonStyles({ variant: "ghost", size: "icon" })}>
              {playing ? <Pause className="size-5" strokeWidth={1.75} aria-hidden /> : <Play className="size-5" strokeWidth={1.75} aria-hidden />}
            </button>
          )}
          <Link to="/designs" className={cn(buttonStyles({ variant: "secondary" }), "max-sm:flex-1")}>
            See all {COUNT} designs
          </Link>
        </div>
      </div>
    </div>
  );
}
