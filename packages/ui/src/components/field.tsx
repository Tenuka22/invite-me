import { Field as BaseField } from "@base-ui/react/field";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import { cn } from "@invite-me/ui/lib/utils";
import type { ComponentProps, ReactNode } from "react";

/** Control frame shared by Input, Textarea, InputGroup and Select. 48px on phones, 44px when compact. */
export const CONTROL =
  "w-full min-h-12 rounded-md border border-border-strong bg-surface px-4 py-2 text-body text-text " +
  "placeholder:text-text-placeholder transition-[border-color,background-color] duration-(--duration-fast) ease-(--ease-out) " +
  "hover:border-text-muted " +
  "focus-visible:border-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring " +
  "data-[invalid]:border-danger data-[readonly]:bg-sunken data-[readonly]:hover:border-border-strong " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const COMPACT = "min-h-11 py-1.5 text-label";

type FieldProps = {
  label: string;
  /** Helper text under the control. */
  description?: string;
  /** Inline error. Say how to fix it. */
  error?: string;
  /** Marks the label "optional". */
  optional?: boolean;
  className?: string;
  children?: ReactNode;
};

/** Label, helper, control and inline error, linked for screen readers. Wrap any control that is a Field.Control. */
export function Field({ label, description, error, optional, className, children }: FieldProps) {
  return (
    <BaseField.Root invalid={Boolean(error)} className={cn("grid gap-1.5", className)}>
      <BaseField.Label className="text-label font-medium text-text">
        {label}
        {optional ? <span className="ml-1.5 font-normal text-text-muted">(optional)</span> : null}
      </BaseField.Label>
      {children}
      {description ? <BaseField.Description className="text-label text-text-muted">{description}</BaseField.Description> : null}
      <BaseField.Error match={Boolean(error)} className="text-label font-medium text-danger">
        {error}
      </BaseField.Error>
    </BaseField.Root>
  );
}

/** Text input. `density="compact"` (44px) is for dense desktop forms only. */
export function Input({
  className,
  density,
  ...props
}: Omit<ComponentProps<typeof BaseField.Control>, "className"> & { className?: string; density?: "default" | "compact" }) {
  return <BaseField.Control {...props} className={cn(CONTROL, density === "compact" && COMPACT, className)} />;
}

export function Textarea({ className, ...props }: Omit<ComponentProps<"textarea">, "className"> & { className?: string }) {
  return <BaseField.Control render={<textarea rows={3} />} {...(props as object)} className={cn(CONTROL, "min-h-24 resize-y", className)} />;
}

/**
 * A control with a leading or trailing adornment (icon, currency, unit). Put one `Input` inside;
 * the frame takes the border, so the inner input is borderless and the focus ring wraps both.
 */
export function InputGroup({
  leading,
  trailing,
  className,
  children,
}: {
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        CONTROL,
        "flex items-center gap-2 px-3 has-[:focus-visible]:border-focus-ring has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring",
        "[&_input]:min-h-0 [&_input]:flex-1 [&_input]:border-0 [&_input]:bg-transparent [&_input]:p-0 [&_input]:outline-none",
        "has-disabled:cursor-not-allowed has-disabled:opacity-50",
        className,
      )}
    >
      {leading ? <span className="inline-flex shrink-0 items-center text-text-muted">{leading}</span> : null}
      {children}
      {trailing ? <span className="inline-flex shrink-0 items-center text-text-muted">{trailing}</span> : null}
    </div>
  );
}

/** A labelled group of related controls (radio sets, checkbox sets). */
export function Fieldset({ legend, description, className, children }: { legend: string; description?: string; className?: string; children: ReactNode }) {
  return (
    <BaseFieldset.Root className={cn("grid gap-3", className)}>
      <BaseFieldset.Legend className="text-label font-medium text-text">{legend}</BaseFieldset.Legend>
      {description ? <p className="-mt-2 text-label text-text-muted">{description}</p> : null}
      {children}
    </BaseFieldset.Root>
  );
}
