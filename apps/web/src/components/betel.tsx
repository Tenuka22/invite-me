import { cn } from "@invite-me/ui/lib/utils";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { type CSSProperties, useEffect } from "react";

import { FLAT, HEPPUWA_DEPTH, Heppuwa, TALL } from "@/components/heppuwa";
import { mark, tile as markTile } from "../../../../brand/source/shapes.json";

/**
 * One betel leaf is one seat. Close family in Sri Lanka are traditionally invited to a wedding with a
 * sheaf of betel, so replies are drawn as a sheaf filling up. The four states differ in shape as well
 * as colour, and always sit beside a word.
 */
export type LeafState = "coming" | "maybe" | "declined" | "waiting";
export type LeafCounts = Record<LeafState, number>;

// Leaf artwork: "paan" (betel leaf) from IconOven, https://iconoven.com/icons, MIT licence, © Appic Marketing.
export const LEAF = "M12 7.5c-1.75-2.75-7.75-3-7.75 2.5c0 3.75 2.75 5.75 5.25 7.75c1.25 1 2 2 2.5 3.5c.5-1.5 1.25-2.5 2.5-3.5c2.5-2 5.25-4 5.25-7.75c0-5.5-6-5.25-7.75-2.5";
export const STEM = "M12 7.5c0-1.75.5-3.25 1.75-4.5";

/**
 * One leaf, drawn after a real betel leaf with its seven ribs, in four states: fresh, ripening, dried, and a pale paper one
 * for an answer that hasn't come. Its stem meets the blade at 0,0 and its tip points up. `public/betel/leaf.svg` is the
 * drawing; the pictures are made from it so that a hand of forty stays quick to move.
 */
function LeafArt({ state }: { state: LeafState }) {
  return <image href={`/betel/${state}.webp`} x={-60} y={-141.3} width={120} height={173.3} className={state === "waiting" ? "leaf-waiting" : undefined} />;
}

/** The Invite Me mark, "im", in one colour. Drawn in `brand/source`. With `tile` the letters are cut out of a square, as they are beside the name. */
export function BrandMark({ className = "size-7", tile = false }: { className?: string; tile?: boolean }) {
  return (
    <svg viewBox={tile ? "-34.33 -34.33 166.66 166.66" : "-4 -4 106 106"} aria-hidden className={className} fill="currentColor">
      <path fillRule="evenodd" d={tile ? markTile : mark} />
    </svg>
  );
}

/** A single leaf, for keys and explanations. Decorative: the word beside it carries the meaning. */
export function Leaf({ state, className }: { state: LeafState; className?: string }) {
  return (
    <svg viewBox="-54 -138 108 170" aria-hidden className={className}>
      <LeafArt state={state} />
    </svg>
  );
}

/** From the stem's end to the leaf's tip. */
const TIP = 138;
/** How much further out each layer starts than the one lying on it. */
const LAYER = 36;
/** How much higher each layer lies than the one under it. */
const THICK = 13;
type Place = { layer: number; out: number; /** Which way the tip points, in radians: 0 to the right, a quarter turn towards us. */ round: number; rise: number; high: number };

/**
 * Where each leaf lies in the dish: flat, stem to the middle and tip over the rim, in rings, each ring on the one below.
 * The first places are the top ring's, and in each ring those nearest to us, so the leaves that matter most are never
 * hidden.
 */
function lay(total: number): Place[] {
  const out = (layer: number) => 6 + layer * LAYER;
  const room = (layer: number) => Math.floor((2 * Math.PI * (out(layer) + 62)) / 54);
  let layers = 1;
  let space = room(0);
  while (space < total) space += room(layers++);
  let left = total;
  const places: Place[] = [];
  for (let layer = 0; layer < layers; layer++) {
    const count = layer === layers - 1 ? left : Math.min(left, Math.round((total * room(layer)) / space));
    left -= count;
    // The lowest hang a little over the rim; the higher ones are held up by those beneath.
    const under = layers - 1 - layer;
    for (let i = 0; i < count; i++) places.push({ layer, out: out(layer), round: 0.38 + layer * 0.5 + (i / count) * Math.PI * 2, rise: Math.min(0.12, under * 0.05 - 0.02), high: under * THICK });
  }
  return places.sort((a, b) => a.layer - b.layer || Math.sin(b.round) - Math.sin(a.round));
}

/** Puts the leaf drawing on that place, seen from where the dish is seen. */
function laid({ out, round, rise, high }: Place) {
  const [x, z] = [Math.cos(round), Math.sin(round)];
  const [alongX, alongY] = [x * Math.cos(rise), z * Math.cos(rise) * FLAT - Math.sin(rise) * TALL];
  return `matrix(${[-z, x * FLAT, -alongX, -alongY, out * x, out * z * FLAT - high * TALL].map((n) => n.toFixed(3)).join(" ")})`;
}

const ORDER = ["coming", "maybe", "declined", "waiting"] as const;

/** Leaves that belong to somebody: pointing at one lifts all of theirs. */
export type Owned = { id: string; counts: LeafCounts };

/**
 * Betel laid in its heppuwa, one leaf per seat. With `owners` each leaf knows its family: `lifted` slides theirs out of the pile,
 * and `onLift` and `onPick` report the pointer. The names are always listed beside it, so it stays a picture to a
 * screen reader.
 */
export function Sheaf({ counts, label, only, owners, lifted, onLift, onPick, className }: { counts: LeafCounts; label: string; /** Picks out the leaves of one answer; the others step back. */ only?: LeafState | null; owners?: readonly Owned[]; lifted?: string | null; onLift?: (id: string | null) => void; onPick?: (id: string) => void; className?: string }) {
  const leaves = ORDER.flatMap((state) =>
    owners ? owners.flatMap((o) => Array.from({ length: o.counts[state] }, () => ({ state, id: o.id as string | null }))) : Array.from({ length: counts[state] }, () => ({ state, id: null as string | null })),
  );
  const places = lay(leaves.length);
  const top = places.at(0)?.high ?? 0;
  const reach = Math.max(6, places.at(-1)?.out ?? 0) + TIP;
  // The dish is as wide as the lowest leaves need to lie on its rim, with only their tips over it.
  const dish = (reach - 14) / 100;
  const wide = reach + 6;
  const above = Math.max(reach * FLAT + 14, top + TIP * FLAT + 40);
  // Drawn from the bottom of the pile up, and in each ring from the far side to ours.
  const drawn = leaves.map((leaf, i) => ({ ...leaf, place: places[i]!, i })).reverse();
  return (
    <svg role="img" aria-label={label} viewBox={`${-wide} ${-above} ${2 * wide} ${above + HEPPUWA_DEPTH * dish}`} onPointerLeave={onLift ? () => onLift(null) : undefined} className={cn("block h-auto w-full overflow-visible", className)}>
      <g transform={`scale(${dish})`}>
        <Heppuwa />
      </g>
      {drawn.map((leaf) => {
        const up = lifted != null && lifted === leaf.id;
        const back = (only && only !== leaf.state) || (lifted != null && !up);
        return (
          <g key={leaf.i} transform={laid(leaf.place)}>
            {/* Keyed by its answer, so a reply that changes makes its leaf come up again. */}
            <g key={leaf.state} className="leaf-pop" style={{ animationDelay: `${Math.min(leaf.i * 16, 600)}ms` }}>
              <g
                className={cn("transition-[translate] duration-(--duration-slow) ease-(--ease-out)", onPick && leaf.id && "cursor-pointer")}
                style={{ translate: up ? "0 -26px" : "0 0" }}
                onPointerEnter={onLift && leaf.id ? () => onLift(leaf.id) : undefined}
                onClick={onPick && leaf.id ? () => onPick(leaf.id!) : undefined}
              >
                {/* A muted leaf is the same one, thin, over paper. Fading it alone would show the leaves behind. */}
                {back && leaf.state !== "waiting" ? <LeafArt state="waiting" /> : null}
                <g className="transition-opacity duration-(--duration-base)" opacity={back && leaf.state !== "waiting" ? 0.3 : 1}>
                  <LeafArt state={leaf.state} />
                </g>
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

const HERO_ROWS = [
  { count: 18, radius: 300, spread: 82, scale: 1.3, lean: 1 },
  { count: 14, radius: 190, spread: 80, scale: 1.3, lean: 0.7 },
  { count: 8, radius: 84, spread: 74, scale: 1.25, lean: 0.4 },
];

/** The full, overlapping sheaf. It opens on load, leans towards the pointer and folds as the page scrolls. Decorative. */
export function HeroSheaf({ className }: { className?: string }) {
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const open = useSpring(useTransform(scrollY, [0, 700], [1, 0.5]), { stiffness: 120, damping: 24 });
  const lean = useSpring(0, { stiffness: 50, damping: 12 });
  const leanDeg = useMotionTemplate`${lean}deg`;
  useEffect(() => {
    if (still) return;
    const follow = (event: PointerEvent) => {
      if (event.pointerType === "mouse") lean.set((event.clientX / window.innerWidth - 0.5) * 16);
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [still, lean]);
  return (
    <motion.svg
      viewBox="-460 -460 920 520"
      aria-hidden
      className={cn("block overflow-visible", className)}
      style={still ? undefined : ({ "--open": open, "--lean": leanDeg } as CSSProperties)}
    >
      {HERO_ROWS.flatMap((row, r) =>
        Array.from({ length: row.count }, (_, i) => {
          const angle = -row.spread + (2 * row.spread * i) / (row.count - 1);
          return (
            <g key={`${row.radius}-${i}`} className="sheaf-leaf" style={{ "--a": `${angle.toFixed(2)}deg`, "--k": row.lean, "--wait": `${(2 - r) * 140 + Math.round(Math.abs(angle) * 3)}ms` } as CSSProperties}>
              <g transform={`translate(0 ${-row.radius}) scale(${row.scale})`}>
                <LeafArt state="coming" />
              </g>
            </g>
          );
        }),
      )}
    </motion.svg>
  );
}

/** More leaves than this are too small to read in a list row; the row states the seat count in words. */
const SPRIG_MAX = 5;

/** One family as a small sprig: a leaf per seat. Decorative, always beside the family's name and status. */
export function Sprig({ counts, className }: { counts: LeafCounts; className?: string }) {
  const states = (["coming", "maybe", "waiting", "declined"] as const).flatMap((s) => Array.from({ length: counts[s] }, () => s)).slice(0, SPRIG_MAX);
  return (
    <svg viewBox="-125 -146 250 182" aria-hidden className={cn("h-12", className)}>
      {states.map((state, i) => (
        <g key={i} transform={`rotate(${(i - (states.length - 1) / 2) * 25}) translate(0 -8)`}>
          <g key={state} className="leaf-pop" style={{ animationDelay: `${i * 60}ms` }}>
            <LeafArt state={state} />
          </g>
        </g>
      ))}
    </svg>
  );
}
