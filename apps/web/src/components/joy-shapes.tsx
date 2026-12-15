import { cn } from "@invite-me/ui/lib/utils";
import type { ReactNode } from "react";
import { PuffyCloud } from "trazo-stickers";

/** Flat organic shapes the landing page sets behind posters, as colour blocks. Decorative only. */
const BLOBS = {
  circle: "M50 5a45 45 0 1 1 0 90 45 45 0 0 1 0-90Z",
  cloud: "M22 78C9 78 3 66 7 56c3-8 10-12 18-10 2-14 14-23 27-20 9 2 15 8 17 15 11-4 22 3 23 14 9 1 14 9 12 17-2 8-9 8-14 8Z",
  pear: "M52 6c8 0 12 8 12 14 0 5 8 8 14 20 7 14 7 36-4 46-10 9-30 12-44 4C16 82 10 64 18 48c6-12 13-14 14-22 1-8 9-20 20-20Z",
  bean: "M30 12c14-8 38-6 52 8 14 14 14 38 2 54-10 14-30 18-46 12C22 80 8 66 10 48 12 32 18 18 30 12Z",
} as const;

export function Blob({ shape, className }: { shape: keyof typeof BLOBS; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn("pointer-events-none", className)}>
      <path d={BLOBS[shape]} fill="currentColor" />
    </svg>
  );
}

/** A crayon cloud sticker (Trazo) with a callout written on it. */
export function CloudNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative grid aspect-[3/2] w-52 place-items-center text-text", className)}>
      <PuffyCloud size={208} color="var(--surface-raised)" className="absolute inset-0 size-full drop-shadow-[0_2px_0_var(--text)]" aria-hidden />
      <p className="relative max-w-[8.5rem] text-center font-label text-caption font-medium leading-snug">{children}</p>
    </div>
  );
}
