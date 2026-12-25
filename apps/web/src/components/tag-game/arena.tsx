import type { Side } from "@invite-me/api/invites/party";
import type { Runner } from "@invite-me/api/invites/tag-game";
import { type KeyboardEvent, type PointerEvent, type ReactNode, type Ref, useEffect, useImperativeHandle, useRef } from "react";

import { LEAF, STEM } from "@/components/betel";

import { Chase, type Face, type Point, outlineOf } from "./chase";
import { Painter, type Sprite, VIEW } from "./draw";

export type ArenaState = { phase: Chase["phase"]; free: [number, number]; replaying: boolean };
export type ArenaHandle = { start: (first: Side) => void; skip: () => void; replay: () => void };
export type Arrival = { partyId: string; text: string };

const STEP = 1 / 60;
/** Every other step is kept for the replay. */
const FRAME = STEP * 2;
/** The most a replay remembers. */
const MAX_FRAMES = 2400;
/** Frames kept after the finish. */
const AFTER = 45;
/** Seconds a tap or a key press keeps leading a side after it ends. */
const LINGER = 1.2;
const LEAD_SPEED = 9;
const FIELDS = 6;

/** Keys that lead a side: arrows for the side you chose, W A S D for a second player. */
const KEYS: Record<string, { own: boolean; x: number; y: number }> = {
  arrowup: { own: true, x: 0, y: -1 },
  arrowdown: { own: true, x: 0, y: 1 },
  arrowleft: { own: true, x: -1, y: 0 },
  arrowright: { own: true, x: 1, y: 0 },
  w: { own: false, x: 0, y: -1 },
  s: { own: false, x: 0, y: 1 },
  a: { own: false, x: -1, y: 0 },
  d: { own: false, x: 1, y: 0 },
};

type Frame = { faces: readonly Face[]; data: Float32Array; tags: Point[] };

function record(chase: Chase, previous: Frame | undefined, tags: Point[]): Frame {
  const same = previous && previous.faces.length === chase.faces.length && previous.faces.every((f, i) => f === chase.faces[i]);
  const faces = same ? previous.faces : [...chase.faces];
  const data = new Float32Array(faces.length * FIELDS);
  faces.forEach((f, i) => data.set([f.x, f.y, f.z, f.r, f.it ? 1 : 0, f.itFor], i * FIELDS));
  return { faces, data, tags };
}

/** The sprites for a moment between two recorded frames. */
function between(a: Frame, b: Frame | undefined, t: number): Sprite[] {
  const next = b && b.faces === a.faces ? b.data : a.data;
  return a.faces.map((face, i) => {
    const at = i * FIELDS;
    const mix = (k: number) => a.data[at + k]! + (next[at + k]! - a.data[at + k]!) * t;
    return { side: face.side, runner: face.runner, state: face.state, x: mix(0), y: mix(1), z: mix(2), r: mix(3), it: a.data[at + 4] === 1, itFor: a.data[at + 5]! };
  });
}

type Props = {
  ref: Ref<ArenaHandle>;
  runners: readonly Runner[];
  /** The families who said yes since the page opened, to be named as they run in. */
  arrivals: readonly Arrival[];
  /** The side the first finger, the mouse and the arrow keys lead. */
  side: Side;
  /** Reduced motion: show how it ends, with nothing moving. */
  still: boolean;
  onState: (state: ArenaState) => void;
  onTag: (by: Runner, caught: Runner) => void;
  label: string;
  children?: ReactNode;
};

type Engine = {
  chase: Chase;
  painter: Painter | null;
  frames: Frame[];
  /** Frames still to record after the finish; zero when not recording. */
  tail: number;
  replay: number | null;
  shown: number;
  lastRequest: number;
  clock: number;
  carry: number;
  /** Seconds since anything worth animating happened. */
  quiet: number;
  visible: boolean;
  pointers: Map<number, Side>;
  keys: Set<string>;
  until: Record<Side, number>;
  announced: string;
  named: Set<Arrival>;
};

export function Arena({ ref, runners, arrivals, side, still, onState, onTag, label, children }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const engine: Engine = (engineRef.current ??= {
    chase: new Chase(outlineOf(LEAF)),
    painter: null,
    frames: [],
    tail: 0,
    replay: null,
    shown: 0,
    lastRequest: 0,
    clock: 0,
    carry: 0,
    quiet: 0,
    visible: true,
    pointers: new Map(),
    keys: new Set(),
    until: { 1: 0, 2: 0 },
    announced: "",
    named: new Set(),
  });
  // The loop outlives renders, so it reads the latest props from here.
  const latest = useRef({ side, still, onState, onTag });
  latest.current = { side, still, onState, onTag };

  function report() {
    const { chase, replay } = engine;
    const free: [number, number] = [chase.standing(1), chase.standing(2)];
    const key = `${chase.phase} ${free.join()} ${replay !== null}`;
    if (key === engine.announced) return;
    engine.announced = key;
    latest.current.onState({ phase: chase.phase, free, replaying: replay !== null });
  }

  function paint(dt: number) {
    engine.painter?.draw(engine.chase.faces, dt, engine.clock, engine.chase.lead);
  }

  function frame(now: number) {
    engine.lastRequest = 0;
    const { chase, painter } = engine;
    const dt = engine.shown ? Math.min(0.1, (now - engine.shown) / 1000) : STEP;
    engine.shown = now;
    engine.clock += dt;
    engine.quiet += dt;
    if (!painter) return;

    if (engine.replay !== null) {
      const last = engine.frames.length - 1;
      const at = Math.floor(engine.replay);
      // Fast, then slow for the last catch.
      const speed = last - engine.replay > AFTER + 40 ? 1.8 : 0.55;
      const next = Math.min(last, engine.replay + (dt / FRAME) * speed);
      for (let i = at + 1; i <= Math.floor(next); i++) for (const tag of engine.frames[i]!.tags) painter.caught(tag);
      engine.replay = next < last ? next : null;
      painter.draw(between(engine.frames[at]!, engine.frames[at + 1], engine.replay === null ? 0 : engine.replay % 1), dt, engine.clock, { 1: null, 2: null });
      engine.quiet = 0;
    } else {
      steer(dt);
      engine.carry += dt;
      let tags: Point[] = [];
      for (; engine.carry >= STEP; engine.carry -= STEP) {
        const events = chase.step(STEP);
        for (const event of events) {
          if (event.type === "tag") {
            const at = { x: (event.by.x + event.caught.x) / 2, y: (event.by.y + event.caught.y) / 2 };
            painter.caught(at);
            tags.push(at);
            latest.current.onTag(event.by.runner, event.caught.runner);
          } else {
            engine.tail = AFTER;
          }
          engine.quiet = 0;
        }
        const recording = chase.phase === "run" || engine.tail > 0;
        if (recording && Math.round(chase.time / STEP) % 2 === 0) {
          engine.frames.push(record(chase, engine.frames.at(-1), tags));
          if (engine.frames.length > MAX_FRAMES) engine.frames.shift();
          tags = [];
          if (chase.phase === "over") engine.tail -= 1;
        }
      }
      if (chase.phase === "run") engine.quiet = 0;
      paint(dt);
    }
    report();
    // After a while nothing new happens: rest, and save the battery.
    if (engine.quiet < 14 || painter.busy) wake(false);
    else engine.shown = 0;
  }

  function wake(fresh = true) {
    if (fresh) engine.quiet = 0;
    if (latest.current.still || !engine.visible || engine.lastRequest) return;
    engine.lastRequest = requestAnimationFrame(frame);
  }

  /** Moves the points the sides are led to, and lets go of those nobody is holding. */
  function steer(dt: number) {
    const { chase, keys, pointers, until } = engine;
    for (const key of keys) {
      const move = KEYS[key]!;
      const who: Side = move.own ? latest.current.side : latest.current.side === 1 ? 2 : 1;
      let at = chase.lead[who];
      if (!at) {
        const free = chase.faces.filter((f) => f.side === who && !f.partner);
        at = free.length > 0 ? { x: free.reduce((n, f) => n + f.x, 0) / free.length, y: free.reduce((n, f) => n + f.y, 0) / free.length } : { x: 12, y: 11 };
      }
      chase.lead[who] = {
        x: Math.min(19.5, Math.max(4.5, at.x + move.x * LEAD_SPEED * dt)),
        y: Math.min(17.5, Math.max(6.5, at.y + move.y * LEAD_SPEED * dt)),
      };
      until[who] = engine.clock + LINGER;
    }
    for (const who of [1, 2] as const) {
      if (chase.lead[who] && engine.clock > until[who] && ![...pointers.values()].includes(who)) chase.lead[who] = null;
    }
  }

  function settle() {
    engine.chase.settle();
    engine.painter?.clear();
    paint(1);
    report();
  }

  useImperativeHandle(ref, () => ({
    start(first) {
      engine.replay = null;
      engine.painter?.clear();
      engine.frames = [];
      engine.tail = 0;
      engine.chase.start(first);
      report();
      wake();
      // Ready for the arrow keys, without a ring round the whole leaf until a key is used.
      wrap.current?.setAttribute("data-quiet", "");
      wrap.current?.focus({ preventScroll: true });
    },
    skip() {
      engine.replay = null;
      engine.tail = 0;
      engine.frames = [];
      settle();
      wake();
    },
    replay() {
      if (engine.frames.length < 2) return;
      engine.painter?.clear();
      engine.replay = 0;
      report();
      wake();
    },
  }));

  useEffect(() => {
    const painter = new Painter(canvas.current!, () => (latest.current.still ? paint(0) : wake(false)));
    engine.painter = painter;
    const resize = new ResizeObserver(([entry]) => {
      painter.resize(entry!.contentRect.width);
      if (latest.current.still) paint(0);
      else wake(false);
    });
    resize.observe(wrap.current!);
    const seen = new IntersectionObserver(([entry]) => {
      engine.visible = entry!.isIntersecting;
      engine.shown = 0;
      if (engine.visible) wake(false);
    });
    seen.observe(wrap.current!);
    return () => {
      resize.disconnect();
      seen.disconnect();
      cancelAnimationFrame(engine.lastRequest);
      engine.lastRequest = 0;
      engine.painter = null;
    };
  }, []);

  useEffect(() => {
    engine.chase.setRunners(runners);
    for (const arrival of arrivals) {
      if (engine.named.has(arrival)) continue;
      const runner = runners.find((r) => r.partyId === arrival.partyId);
      if (!runner) continue;
      engine.named.add(arrival);
      engine.replay = null;
      engine.painter?.name(runner.id, arrival.text);
    }
    if (still) settle();
    else {
      report();
      wake();
    }
  }, [runners, arrivals, still]);

  function at(event: PointerEvent): Point {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: VIEW.x + ((event.clientX - box.left) / box.width) * VIEW.width, y: VIEW.y + ((event.clientY - box.top) / box.height) * VIEW.height };
  }

  function lead(event: PointerEvent) {
    const held = engine.pointers.get(event.pointerId);
    // A mouse leads just by moving over the leaf; a finger has to be down.
    const who: Side | null = held ?? (event.pointerType === "mouse" ? latest.current.side : null);
    if (!who || engine.chase.phase !== "run") return;
    engine.chase.lead[who] = at(event);
    engine.until[who] = engine.clock + LINGER;
    wake();
  }

  function down(event: PointerEvent) {
    if (engine.chase.phase !== "run") return;
    const own = latest.current.side;
    // A second finger at the same time plays the other side.
    const who: Side = [...engine.pointers.values()].includes(own) ? (own === 1 ? 2 : 1) : own;
    engine.pointers.set(event.pointerId, who);
    event.currentTarget.setPointerCapture(event.pointerId);
    lead(event);
  }

  function key(event: KeyboardEvent, pressed: boolean) {
    const name = event.key.toLowerCase();
    if (!KEYS[name] || event.ctrlKey || event.metaKey || event.altKey || engine.chase.phase !== "run") return;
    event.preventDefault();
    event.currentTarget.removeAttribute("data-quiet");
    if (pressed) engine.keys.add(name);
    else engine.keys.delete(name);
    wake();
  }

  return (
    <div className="relative w-full" style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}>
      <div
        ref={wrap}
        role="application"
        aria-label={label}
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={lead}
        onPointerUp={(event) => engine.pointers.delete(event.pointerId)}
        onPointerCancel={(event) => engine.pointers.delete(event.pointerId)}
        onKeyDown={(event) => key(event, true)}
        onKeyUp={(event) => key(event, false)}
        onBlur={(event) => {
          event.currentTarget.removeAttribute("data-quiet");
          engine.keys.clear();
        }}
        className="absolute inset-0 cursor-crosshair select-none rounded-lg [-webkit-tap-highlight-color:transparent] data-quiet:outline-none"
        style={{ touchAction: engine.chase.phase === "run" && !still ? "none" : "pan-y" }}
      >
        <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} aria-hidden className="absolute inset-0 size-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <defs>
            <radialGradient id="arena-leaf" cx="0.5" cy="0.22" r="0.8">
              <stop offset="0" stopColor="#4c9f52" />
              <stop offset="0.6" stopColor="#23743f" />
              <stop offset="1" stopColor="#14522f" />
            </radialGradient>
            <clipPath id="arena-edge">
              <path d={LEAF} />
            </clipPath>
          </defs>
          <path d={STEM} stroke="#6d9b45" strokeWidth={0.55} />
          <path d={LEAF} fill="url(#arena-leaf)" />
          <g clipPath="url(#arena-edge)">
            {/* The pleats between the ribs, every other one in shade, then the ribs themselves. */}
            <path d="M12 7.5C9.6 10 9 15 11.4 19.6C8.6 17.5 6 12.5 12 7.5ZM12 7.5C14.4 10 15 15 12.6 19.6C15.4 17.5 18 12.5 12 7.5Z" fill="#082a18" fillOpacity={0.2} />
            <path d="M12 7.5V20.6" stroke="#cfe6a0" strokeWidth={0.15} />
            <path d="M12 7.5C9.6 10 9 15 11.4 19.6M12 7.5C14.4 10 15 15 12.6 19.6M12 7.5C6.6 8.9 5.8 13.5 9.4 17.8M12 7.5C17.4 8.9 18.2 13.5 14.6 17.8M12 7.5C6.5 6.4 4 9 6.2 14.2M12 7.5C17.5 6.4 20 9 17.8 14.2" stroke="#cfe6a0" strokeOpacity={0.7} strokeWidth={0.1} />
            <path d={LEAF} stroke="#8fc46b" strokeOpacity={0.6} strokeWidth={0.22} />
          </g>
        </svg>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      </div>
      {children}
    </div>
  );
}
