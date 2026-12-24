import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@invite-me/ui/lib/utils";
import { ArrowUpRight, Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "danger" | "link";
/** `compact` is 36px and only for dense desktop tables; use it behind `lg:` and pointer-only layouts. */
export type ButtonSize = "md" | "lg" | "icon" | "compact";

const VARIANT: Record<ButtonVariant, string> = {
  /** Areca red: the screen's one main action. */
  primary: "bg-areca text-white hover:bg-areca-hover",
  secondary: "bg-surface text-text border border-border-strong hover:bg-sunken",
  /** Young leaf: a friendly highlight. Betel ink in either theme. */
  accent: "bg-young text-betel hover:brightness-105",
  ghost: "bg-transparent text-text hover:bg-sunken",
  danger: "bg-danger-soft text-danger border border-danger/30 hover:bg-danger-soft/70",
  link: "h-auto min-h-0 bg-transparent p-0 text-primary underline-offset-4 hover:underline",
};
const SIZE: Record<ButtonSize, string> = {
  md: "h-11 min-w-11 px-6 text-label",
  lg: "h-12 min-w-12 px-7 text-label",
  icon: "size-11 p-0",
  compact: "h-9 min-w-9 px-3 text-label",
};

/** Class names for anything that must look like a Button but is not one (for example a router Link). */
export function buttonStyles({ variant = "primary", size = "md", className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-label text-label font-semibold no-underline",
    "transition-[background-color,transform] duration-(--duration-fast) ease-(--ease-out) active:scale-[0.96]",
    "data-disabled:cursor-not-allowed data-disabled:opacity-50 disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT[variant],
    variant === "link" ? undefined : SIZE[size],
    className,
  );
}

export type ButtonProps = Omit<ComponentProps<typeof BaseButton>, "className"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** Replaces the leading icon with a spinner, keeps the label, announces busy and blocks presses. */
  loading?: boolean;
  /** Icon shown before the label. */
  icon?: ReactNode;
  /** Adds the round arrow after the label, the call-to-action shape of the public site. */
  arrow?: boolean;
};

/** The round arrow that closes a call-to-action pill. Takes its colours from the pill around it. */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-background text-text", className)}>
      <ArrowUpRight className="size-4 transition-transform duration-(--duration-base) ease-(--ease-out) group-hover/pill:translate-x-px group-hover/pill:-translate-y-px motion-reduce:transition-none" strokeWidth={2.25} />
    </span>
  );
}

/** The one button. Use `loading` for async actions so the label never disappears. */
export function Button({ variant, size, className, loading, icon, arrow, disabled, children, ...props }: ButtonProps) {
  return (
    <BaseButton
      type="button"
      {...props}
      disabled={disabled || loading}
      focusableWhenDisabled={loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, size, className: cn(arrow && "group/pill pr-2", className) })}
    >
      {loading ? <Loader2 className="size-5 animate-spin" strokeWidth={1.75} aria-hidden /> : icon}
      {children}
      {arrow ? <ArrowDot /> : null}
    </BaseButton>
  );
}
