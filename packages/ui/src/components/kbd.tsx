import { cn } from "@invite-me/ui/lib/utils";
import type { ComponentProps } from "react";

/** An inline key chip for a keyboard shortcut. Takes its colour from the line it sits in. */
export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      {...props}
      className={cn(
        "inline-flex min-h-6 min-w-6 items-center justify-center rounded-sm border border-border bg-surface px-1.5 font-sans text-caption font-medium leading-none",
        className,
      )}
    />
  );
}
