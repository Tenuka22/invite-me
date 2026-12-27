import { cn } from "@invite-me/ui/lib/utils";

/** A loading placeholder that shimmers on the compositor (see `.sk` in globals.css). A span, so it can stand in a line of text. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("sk rounded-md", className)} />;
}
