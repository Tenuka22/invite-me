import { cn } from "@invite-me/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** One row of actions, each an icon over its word, all the same width. Children are made with `actionStyles`. */
export function ActionBar({ children }: { children: ReactNode }) {
  return <div className="flex w-full max-w-[26rem] gap-1 rounded-xl bg-surface p-1.5 text-text shadow-raised">{children}</div>;
}

/** `main` is the one people come for; it gets the red key. */
export function actionStyles(main = false) {
  return cn(
    "grid min-h-14 min-w-0 flex-1 content-center justify-items-center gap-1 rounded-lg px-1 text-caption font-semibold no-underline outline-none",
    main ? "key key-areca text-white" : "transition-[background-color,scale] duration-(--duration-fast) hover:bg-sunken active:scale-95",
  );
}

export function ActionLabel({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <>
      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      <span className="max-w-full truncate">{children}</span>
    </>
  );
}
