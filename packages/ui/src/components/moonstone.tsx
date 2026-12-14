import { cn } from "@invite-me/ui/lib/utils";

/**
 * The moonstone (sandakada pahana): a half-round threshold stone carved in concentric bands. Drawn
 * as crisp hairline half-rings in ceremony brass around a small half lotus. Decorative only
 * (`aria-hidden`). At most one per screen: empty states, the closed-link page, ceremonial breaks.
 * `draw` traces the rings in once (the "link sent" and "RSVP received" moments); reduced motion
 * shows them complete.
 */
export function Moonstone({ size = 120, rings = 4, draw = false, className }: { size?: number; rings?: number; draw?: boolean; className?: string }) {
  const radii = Array.from({ length: rings }, (_, i) => 48 - i * (36 / Math.max(1, rings)));
  return (
    <svg
      viewBox="0 0 100 52"
      width={size}
      height={(size * 52) / 100}
      aria-hidden
      className={cn("shrink-0 overflow-visible text-ceremony", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={0.75}
      strokeLinecap="round"
    >
      {radii.map((r, i) => (
        <path
          key={r}
          d={`M ${50 - r} 50 A ${r} ${r} 0 0 1 ${50 + r} 50`}
          pathLength={1}
          className={draw ? "moonstone-draw" : undefined}
          style={draw ? { animationDelay: `${i * 90}ms` } : undefined}
        />
      ))}
      <path d="M 42 50 A 8 8 0 0 1 58 50 Z" fill="currentColor" stroke="none" opacity={0.35} />
      <path d="M 2 50 H 98" />
    </svg>
  );
}

/** A ceremonial section break: a hairline with a small moonstone at its centre. */
export function MoonstoneRule({ className }: { className?: string }) {
  return (
    <div role="separator" className={cn("flex items-center gap-3 text-ceremony", className)}>
      <span aria-hidden className="h-px flex-1 bg-current" />
      <Moonstone size={40} rings={3} />
      <span aria-hidden className="h-px flex-1 bg-current" />
    </div>
  );
}
