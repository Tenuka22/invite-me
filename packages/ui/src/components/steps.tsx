import { cn } from "@invite-me/ui/lib/utils";
import { AlertCircle, Check } from "lucide-react";

export type StepState = "done" | "current" | "todo" | "error";
export type StepItem = { id: string; label: string; state: StepState; description?: string };

/**
 * A progress rail for a multi-step form. It is not gated: a user may jump to any step, so `onStepSelect`
 * makes every step a button. `compact` is a single line, "Guest list" and "2 of 6", for narrow headers.
 * Status is never colour alone: done shows a check, error shows an alert icon and the word "Needs attention".
 */
export function Steps({
  steps,
  orientation = "vertical",
  onStepSelect,
  className,
}: {
  steps: readonly StepItem[];
  orientation?: "vertical" | "horizontal" | "compact";
  onStepSelect?: (id: string) => void;
  className?: string;
}) {
  if (orientation === "compact") {
    const index = steps.findIndex((s) => s.state === "current");
    const current = steps[index] ?? steps[0];
    return (
      <p className={cn("flex items-center gap-2 text-label text-text-muted", className)}>
        <span className="font-medium text-text">{current?.label}</span>
        <span className="tabular-nums">
          {index + 1} of {steps.length}
        </span>
      </p>
    );
  }

  const horizontal = orientation === "horizontal";
  return (
    <ol className={cn(horizontal ? "flex flex-wrap gap-x-6 gap-y-3" : "grid gap-0", className)}>
      {steps.map((step, i) => {
        const isLast = i === steps.length - 1;
        const content = (
          <>
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full border text-label font-semibold tabular-nums",
                step.state === "done" && "border-success bg-success-soft text-success",
                step.state === "current" && "border-primary bg-primary text-primary-foreground",
                step.state === "todo" && "border-border-strong bg-surface text-text-muted",
                step.state === "error" && "border-danger bg-danger-soft text-danger",
              )}
            >
              {step.state === "done" ? <Check className="size-4" strokeWidth={1.75} aria-hidden /> : null}
              {step.state === "error" ? <AlertCircle className="size-4" strokeWidth={1.75} aria-hidden /> : null}
              {step.state === "current" || step.state === "todo" ? i + 1 : null}
            </span>
            <span className="grid gap-0.5">
              <span className={cn("text-label font-medium", step.state === "todo" ? "text-text-muted" : "text-text")}>{step.label}</span>
              {step.description ? <span className="text-caption text-text-muted">{step.description}</span> : null}
              {step.state === "error" ? <span className="text-caption font-medium text-danger">Needs attention</span> : null}
            </span>
          </>
        );
        const rowClass = cn("flex items-start gap-3 rounded-md py-1 text-left", onStepSelect && "min-h-11 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring hover:text-text");
        return (
          <li
            key={step.id}
            aria-current={step.state === "current" ? "step" : undefined}
            className={cn("relative", !horizontal && "pb-6 last:pb-0")}
          >
            {onStepSelect ? (
              <button type="button" onClick={() => onStepSelect(step.id)} className={rowClass}>
                {content}
              </button>
            ) : (
              <div className={rowClass}>{content}</div>
            )}
            {!horizontal && !isLast ? <span className="absolute top-9 bottom-0 left-4 -z-10 w-px bg-border" aria-hidden /> : null}
          </li>
        );
      })}
    </ol>
  );
}
