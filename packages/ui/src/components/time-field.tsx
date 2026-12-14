"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { cn } from "@invite-me/ui/lib/utils";
import { Clock } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { CONTROL } from "./field";

export interface TimeFieldProps {
  label: string;
  /** Canonical time as `9.30 AM`, or "" for none. */
  value: string;
  onChange: (value: string) => void;
  /** Called when the field loses focus, so a form can tell the field was visited. */
  onBlur?: () => void;
  /** Server or form error. Shown instead of the built-in format message. */
  error?: string;
  placeholder?: string;
  className?: string;
}

const FORMAT_ERROR = "Use a time like 9.30 AM";

/** Every 30 minutes from 6.00 AM to 11.30 PM, the hours a wedding usually runs. */
const SLOTS = Array.from({ length: (23 * 60 + 30 - 6 * 60) / 30 + 1 }, (_, i) => {
  const minutes = 6 * 60 + i * 30;
  const hour24 = Math.floor(minutes / 60);
  const hour = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const meridiem = hour24 < 12 ? "AM" : "PM";
  return `${hour}.${String(minutes % 60).padStart(2, "0")} ${meridiem}`;
});

/** Returns the canonical `9.30 AM` form, or null when the text is not a 12-hour time. */
function parseTime(text: string) {
  const match = /^(\d{1,2})[.:](\d{2})\s*(am|pm)$/i.exec(text.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 1 || hour > 12 || minute > 59) return null;
  return `${hour}.${String(minute).padStart(2, "0")} ${match[3]!.toUpperCase()}`;
}

/**
 * A time of day typed as `9.30 AM` or picked from 30-minute suggestions. Free text is allowed; a
 * time that does not parse is flagged when the field loses focus.
 */
export function TimeField({ label, value, onChange, onBlur, error, placeholder = "9.30 AM", className }: TimeFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const [text, setText] = useState(value);
  const [formatError, setFormatError] = useState(false);

  // Keep the typed text in step when the parent sets a new value (for example after a reset).
  useEffect(() => setText(value), [value]);

  const message = error ?? (formatError ? FORMAT_ERROR : undefined);

  return (
    <div className={cn("grid min-w-0 gap-1.5", className)}>
      <label htmlFor={id} className="text-label font-medium text-text">
        {label}
      </label>
      <Autocomplete.Root
        items={SLOTS}
        value={text}
        onValueChange={(next) => {
          setText(next);
          setFormatError(false);
          const parsed = parseTime(next);
          if (parsed) onChange(parsed);
        }}
      >
        <div className="relative">
          <Clock className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-text-muted" strokeWidth={1.75} aria-hidden />
          <Autocomplete.Input
            id={id}
            placeholder={placeholder}
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? messageId : undefined}
            onBlur={() => {
              const parsed = parseTime(text);
              if (text.trim() === "") {
                onChange("");
              } else if (parsed) {
                setText(parsed);
                onChange(parsed);
              } else {
                setFormatError(true);
              }
              onBlur?.();
            }}
            className={cn(CONTROL, "min-h-12 pl-11", message && "border-danger")}
          />
        </div>
        <Autocomplete.Portal>
          <Autocomplete.Positioner sideOffset={6} collisionPadding={12} className="z-(--z-popover) outline-none">
            <Autocomplete.Popup className="w-(--anchor-width) max-w-(--available-width) origin-(--transform-origin) rounded-lg border border-border bg-surface-raised py-1 text-text shadow-overlay outline-none transition-[transform,opacity] duration-(--duration-fast) ease-(--ease-out) data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0">
              <Autocomplete.Empty className="px-4 py-3 text-label text-text-muted">{FORMAT_ERROR}</Autocomplete.Empty>
              <Autocomplete.List className="max-h-(--available-height) overflow-y-auto overscroll-contain outline-none data-empty:p-0">
                {(slot: string) => (
                  <Autocomplete.Item
                    key={slot}
                    value={slot}
                    className="flex min-h-11 cursor-default items-center px-4 text-body text-text outline-none select-none data-highlighted:bg-sunken"
                  >
                    {slot}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      {message ? (
        <p id={messageId} className="text-label font-medium text-danger">
          {message}
        </p>
      ) : null}
    </div>
  );
}
