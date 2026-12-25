import { cn } from "@invite-me/ui/lib/utils";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { type CSSProperties, useEffect } from "react";

/**
 * One betel leaf is one seat. Close family in Sri Lanka are traditionally invited to a wedding with a
 * sheaf of betel, so replies are drawn as a sheaf filling up. The four states differ in shape as well
 * as colour, and always sit beside a word.
 */
export type LeafState = "coming" | "maybe" | "declined" | "waiting";
export type LeafCounts = Record<LeafState, number>;

// Leaf artwork: "paan" (betel leaf) from IconOven, https://iconoven.com/icons, MIT licence, © Appic Marketing.
export const LEAF = "M12 7.5c-1.75-2.75-7.75-3-7.75 2.5c0 3.75 2.75 5.75 5.25 7.75c1.25 1 2 2 2.5 3.5c.5-1.5 1.25-2.5 2.5-3.5c2.5-2 5.25-4 5.25-7.75c0-5.5-6-5.25-7.75-2.5";
const HALF = "M12 7.5c-1.75-2.75-7.75-3-7.75 2.5c0 3.75 2.75 5.75 5.25 7.75c1.25 1 2 2 2.5 3.5z";
export const STEM = "M12 7.5c0-1.75.5-3.25 1.75-4.5";
export const RIB = "M12 10.25V17";

/** Leaf size in drawing units once turned so its stem sits at 0,0 and its tip points up. */
const LEAF_WIDTH = 120;
const LEAF_HEIGHT = 108;
const TURN = "rotate(180) scale(7.6) translate(-12 -7.5)";

function LeafShape({ state, alt = false }: { state: LeafState; alt?: boolean }) {
  const coming = state === "coming";
  if (state === "declined") {
    // A dried leaf with a small cross pressed out of it.
    return (
      <g transform={TURN} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={STEM} stroke="var(--leaf-dry)" strokeWidth={0.8} />
        <path d={LEAF} fill="var(--leaf-dry)" stroke="var(--leaf-dry)" strokeWidth={0.5} />
        <path d="M10.1 9.9l3.8 3.8M13.9 9.9l-3.8 3.8" stroke="#f4f8e9" strokeWidth={1.1} />
      </g>
    );
  }
  return (
    <g transform={TURN} fill="none" stroke={coming ? "var(--leaf-edge)" : "currentColor"} strokeWidth={0.5} strokeLinecap="round" strokeLinejoin="round">
      <path d={STEM} strokeWidth={0.8} stroke={coming ? "var(--leaf-fill)" : undefined} />
      {state === "maybe" ? <path d={HALF} fill="var(--turmeric)" stroke="none" /> : null}
      <path d={LEAF} fill={coming ? (alt ? "var(--leaf-fill-alt)" : "var(--leaf-fill)") : undefined} strokeDasharray={state === "waiting" ? "0.7 1" : undefined} />
      {coming || state === "maybe" ? <path d={RIB} /> : null}
    </g>
  );
}

/** The Invite Me mark: the same leaf in one colour, for the nav and the wordmark. */
export function BrandMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="3 2 18 20.5" aria-hidden className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.7}>
      <path d={LEAF} />
      <path d={STEM} />
      <path d={RIB} />
    </svg>
  );
}

/** A single leaf, for keys and explanations. Decorative: the word beside it carries the meaning. */
export function Leaf({ state, className }: { state: LeafState; className?: string }) {
  return (
    <svg viewBox="-64 -110 128 150" aria-hidden className={className}>
      <LeafShape state={state} />
    </svg>
  );
}

type Row = { count: number; radius: number };
/** Half the opening of the fan, in degrees. */
const SPREAD = 84;
const INNER = 110;

/** Splits the leaves over the number of rows that lets each leaf be largest without overlapping. */
function layout(total: number): { rows: Row[]; scale: number; outer: number } {
  const outer = total <= 8 ? 130 : total <= 20 ? 200 : 335;
  if (total <= 8) return { rows: [{ count: total, radius: outer }], scale: total > 6 ? 0.64 : 0.8, outer };
  let best = { rows: [] as Row[], scale: 0, outer };
  // A second row of only two or three leaves looks broken, so short lists stay in one.
  const maxRows = total <= 12 ? 1 : 7;
  for (let n = 1; n <= maxRows; n++) {
    const step = n > 1 ? (outer - INNER) / (n - 1) : 0;
    const radii = Array.from({ length: n }, (_, i) => outer - i * step);
    const weight = radii.reduce((sum, r) => sum + r + 45, 0);
    let left = total;
    const rows = radii.map((radius, i) => {
      const count = i === n - 1 ? left : Math.min(left, Math.round((total * (radius + 45)) / weight));
      left -= count;
      return { count, radius };
    });
    const fit = rows.map((r) => (r.count > 1 ? ((r.radius + 45) * ((2 * SPREAD * Math.PI) / 180)) / (r.count - 1) / LEAF_WIDTH : 1));
    const scale = Math.min(1, ...fit, n > 1 ? step / LEAF_HEIGHT : 1);
    if (scale > best.scale) best = { rows, scale, outer };
  }
  return best;
}

/** The whole guest list as a fan of leaves. Coming fills from the centre out; the other answers sit together, left to right. */
export function Sheaf({ counts, label, only, className }: { counts: LeafCounts; label: string; /** Picks out the leaves of one answer; the others step back. */ only?: LeafState | null; className?: string }) {
  const { rows, scale, outer } = layout(counts.coming + counts.maybe + counts.declined + counts.waiting);
  const reach = outer + LEAF_HEIGHT * scale + 8;
  const places = [...rows].reverse().flatMap((row) => {
    const spread = Math.min(SPREAD, 18 * (row.count - 1));
    return Array.from({ length: row.count }, (_, i) => ({ radius: row.radius, angle: row.count > 1 ? -spread + (2 * spread * i) / (row.count - 1) : 0, alt: i % 2 === 1 }));
  });
  // Down to the lowest leaf and no further: a short fan would otherwise reserve a blank half-circle under itself.
  const bottom = Math.max(...places.map((place) => -place.radius * Math.cos((place.angle * Math.PI) / 180))) + LEAF_WIDTH * scale * 0.5 + 4;
  const others = (["maybe", "declined", "waiting"] as const).flatMap((state) => Array.from({ length: counts[state] }, () => state));
  const leaves = [
    ...places.slice(0, counts.coming).map((place) => ({ ...place, state: "coming" as LeafState })),
    ...places
      .slice(counts.coming)
      .sort((a, z) => a.angle - z.angle)
      .map((place, i) => ({ ...place, state: others[i]! })),
  ];
  return (
    <svg role="img" aria-label={label} viewBox={`${-reach} ${-reach} ${2 * reach} ${reach + bottom}`} className={cn("block h-auto w-full", className)}>
      {leaves.map((leaf, i) => (
        <g key={`${leaf.radius}:${leaf.angle}`} className="transition-opacity duration-(--duration-slow)" opacity={only && only !== leaf.state ? 0.18 : 1} transform={`rotate(${leaf.angle.toFixed(2)}) translate(0 ${-leaf.radius.toFixed(1)}) scale(${scale.toFixed(3)})`}>
          {/* Keyed by its answer, so a reply that changes makes its leaf pop again. */}
          <g key={leaf.state} className="leaf-pop" style={{ animationDelay: `${Math.min(i * 14, 600)}ms` }}>
            <LeafShape state={leaf.state} alt={leaf.alt} />
          </g>
        </g>
      ))}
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
                <LeafShape state="coming" alt={i % 2 === 1} />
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
/** What is drawn for 1 to 5 leaves, cut close, so a single leaf reads as well as a full sprig. */
const SPRIG_BOX = ["-75 -222 150 142", "-112 -220 224 142", "-165 -222 330 168", "-205 -222 410 190", "-216 -222 432 212"];

/** One family as a small sprig: a leaf per seat. Decorative, always beside the family's name and status. */
export function Sprig({ counts, className }: { counts: LeafCounts; className?: string }) {
  const states = (["coming", "maybe", "waiting", "declined"] as const).flatMap((s) => Array.from({ length: counts[s] }, () => s)).slice(0, SPRIG_MAX);
  return (
    <svg viewBox={SPRIG_BOX[states.length - 1]} aria-hidden className={cn("h-11", className)}>
      {states.map((state, i) => (
        <g key={i} transform={`rotate(${(i - (states.length - 1) / 2) * 34}) translate(0 -130) scale(0.76)`}>
          <g key={state} className="leaf-pop" style={{ animationDelay: `${i * 60}ms` }}>
            <LeafShape state={state} alt={i % 2 === 1} />
          </g>
        </g>
      ))}
    </svg>
  );
}
