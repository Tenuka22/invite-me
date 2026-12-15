import { cn } from "@invite-me/ui/lib/utils";
import { AlertCircle, CheckCircle2, Circle, Clock, HelpCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "ceremony";
export type BadgeSize = "md" | "sm";

const TONE: Record<BadgeTone, string> = {
  neutral: "bg-surface-raised text-text-muted",
  success: "bg-surface-raised text-success",
  warning: "bg-surface-raised text-warning",
  danger: "bg-surface-raised text-danger",
  ceremony: "bg-ceremony-soft text-ceremony-text",
};
const ICON: Record<BadgeTone, LucideIcon> = {
  neutral: Circle,
  success: CheckCircle2,
  warning: HelpCircle,
  danger: AlertCircle,
  ceremony: Clock,
};
const SIZE: Record<BadgeSize, string> = {
  md: "min-h-7 gap-1.5 px-2.5 text-label",
  sm: "h-6 gap-1 px-2 text-caption",
};

/** A status chip. Status is never colour alone: every tone carries an icon and a label. Use `size="sm"` in tables. */
export function Badge({
  tone = "neutral",
  size = "md",
  icon,
  className,
  children,
}: {
  tone?: BadgeTone;
  size?: BadgeSize;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  const Icon = icon ?? ICON[tone];
  return (
    <span className={cn("inline-flex items-center rounded-full border border-current font-medium", SIZE[size], TONE[tone], className)}>
      <Icon className={cn("shrink-0", size === "sm" ? "size-3.5" : "size-4")} strokeWidth={1.75} aria-hidden />
      {children}
    </span>
  );
}
