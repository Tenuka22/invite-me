import { cn } from "@invite-me/ui/lib/utils";
import type { ComponentProps } from "react";

export type CardPadding = "none" | "sm" | "md";

const PADDING: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 md:p-6",
};

/**
 * A flat bordered surface for grouping related content. Never nest cards: use a bordered row or a
 * divider inside a card instead. `interactive` makes the whole card a hover and focus target; put one
 * link or button inside it; the card itself is not a tab stop.
 */
export function Card({
  interactive,
  padding = "md",
  className,
  ...props
}: ComponentProps<"div"> & { interactive?: boolean; padding?: CardPadding }) {
  return (
    <div
      {...props}
      className={cn(
        "rounded-lg border border-border bg-surface",
        PADDING[padding],
        interactive && "transition-[border-color] duration-(--duration-fast) ease-(--ease-out) hover:border-border-strong focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring",
        className,
      )}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex flex-col gap-1.5 pb-4", className)} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 {...props} className={cn("text-title font-semibold text-text", className)} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p {...props} className={cn("text-label text-text-muted", className)} />;
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("grid gap-4", className)} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4", className)} />;
}
