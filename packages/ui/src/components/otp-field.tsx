"use client";

import { OTPField } from "@base-ui/react/otp-field";
import { cn } from "@invite-me/ui/lib/utils";
import { useId } from "react";

export interface OtpFieldProps {
  label: string;
  /** Number of characters in the code. */
  length?: number;
  value?: string;
  onValueChange?: (value: string) => void;
  /** Called once every character is filled, for example to verify the code. */
  onValueComplete?: (value: string) => void;
  description?: string;
  /** Inline error. Say how to fix it. */
  error?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * A one-time code entered one character per cell. Pasting a whole code fills every cell. Cells are
 * 48px, the touch target on phones.
 */
export function OtpField({
  label,
  length = 6,
  value,
  onValueChange,
  onValueComplete,
  description,
  error,
  disabled,
  className,
}: OtpFieldProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy = [description ? descriptionId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-label font-medium text-text">
        {label}
      </label>
      <OTPField.Root
        id={id}
        length={length}
        value={value}
        onValueChange={onValueChange}
        onValueComplete={onValueComplete}
        disabled={disabled}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className="flex max-w-full gap-1.5 sm:gap-2"
      >
        {Array.from({ length }, (_, index) => (
          <OTPField.Input
            key={index}
            aria-label={`Character ${index + 1} of ${length}`}
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            className={cn(
              "h-12 w-12 min-w-0 shrink rounded-md border border-border-strong bg-surface text-center text-title font-semibold text-text tabular-nums outline-none",
              "transition-[border-color] duration-(--duration-fast) ease-(--ease-out) hover:border-text-muted",
              "focus-visible:border-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
              "data-[invalid]:border-danger disabled:cursor-not-allowed disabled:opacity-50",
            )}
          />
        ))}
      </OTPField.Root>
      {description ? (
        <p id={descriptionId} className="text-label text-text-muted">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-label font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
