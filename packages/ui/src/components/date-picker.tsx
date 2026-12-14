"use client";

import { Popover } from "@base-ui/react/popover";
import { cn } from "@invite-me/ui/lib/utils";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { buttonStyles } from "./button";
import { CONTROL } from "./field";

export interface DatePickerProps {
  label: string;
  /** Calendar date as `YYYY-MM-DD`, or "" for none. */
  value: string;
  onChange: (value: string) => void;
  /** Called when the calendar closes, so a form can tell the field was visited. */
  onClose?: () => void;
  placeholder?: string;
  error?: string;
  /** `YYYY-MM-DD`. Days before it cannot be chosen. */
  min?: string;
  /** `YYYY-MM-DD`. Days after it cannot be chosen. */
  max?: string;
  locale?: string;
  className?: string;
}

const DAY_MS = 86_400_000;

/** Dates are handled as UTC midnights so no timezone shifts them. */
function fromISO(iso: string) {
  return new Date(`${iso}T00:00:00Z`);
}
function toISO(date: Date) {
  return date.toISOString().slice(0, 10);
}
function todayISO() {
  return toISO(new Date());
}

/**
 * A single date chosen from a calendar popover. Weeks start on Monday; arrow keys move through the
 * grid, PageUp and PageDown change month, and choosing a day closes the calendar.
 */
export function DatePicker({
  label,
  value,
  onChange,
  onClose,
  placeholder = "Choose a date",
  error,
  min,
  max,
  locale = "en-GB",
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [focusISO, setFocusISO] = useState(() => value || todayISO());
  const [pendingFocus, setPendingFocus] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const errorId = useId();
  const labelId = useId();

  const dayFormat = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const monthFormat = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const shown = value ? dayFormat.format(fromISO(value)) : null;

  const focused = fromISO(focusISO);
  const monthStart = new Date(Date.UTC(focused.getUTCFullYear(), focused.getUTCMonth(), 1));
  // Monday-first offset of the month's first day: Monday 0 … Sunday 6.
  const leading = (monthStart.getUTCDay() + 6) % 7;
  const days = Array.from({ length: 42 }, (_, i) => new Date(monthStart.getTime() + (i - leading) * DAY_MS));
  const weekdays = Array.from({ length: 7 }, (_, i) => weekdayFormat.format(new Date(Date.UTC(2024, 0, 1 + i))));
  const today = todayISO();

  // Keyboard moves can change the month; focus the day once it has rendered.
  useEffect(() => {
    if (!pendingFocus) return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focusISO}"]`)?.focus();
    setPendingFocus(false);
  }, [pendingFocus, focusISO]);

  function focusOn(iso: string) {
    setFocusISO(iso);
    setPendingFocus(true);
  }

  function shiftMonth(months: number) {
    setFocusISO(toISO(new Date(Date.UTC(focused.getUTCFullYear(), focused.getUTCMonth() + months, 1))));
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const dayStep: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in dayStep) {
      event.preventDefault();
      focusOn(toISO(new Date(focused.getTime() + dayStep[event.key]! * DAY_MS)));
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      const next = toISO(new Date(Date.UTC(focused.getUTCFullYear(), focused.getUTCMonth() + (event.key === "PageDown" ? 1 : -1), focused.getUTCDate())));
      focusOn(next);
    }
  }

  function choose(iso: string) {
    onChange(iso);
    setOpen(false);
  }

  return (
    <div className={cn("grid min-w-0 gap-1.5", className)}>
      <span id={labelId} className="text-label font-medium text-text">
        {label}
      </span>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setFocusISO(value || today);
          else onClose?.();
        }}
      >
        <Popover.Trigger
          aria-labelledby={`${labelId} ${labelId}-value`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(CONTROL, "flex items-center gap-2.5 text-left outline-none data-[popup-open]:border-focus-ring", error && "border-danger")}
        >
          <CalendarDays className="size-5 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden />
          <span id={`${labelId}-value`} className={cn("min-w-0 flex-1 truncate", !shown && "text-text-placeholder")}>
            {shown ?? placeholder}
          </span>
          <ChevronDown className={cn("size-5 shrink-0 text-text-muted transition-transform duration-(--duration-fast)", open && "rotate-180")} strokeWidth={1.75} aria-hidden />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={6} collisionPadding={12} className="z-(--z-popover) outline-none">
            <Popover.Popup className="w-[min(100vw-1.5rem,22rem)] origin-(--transform-origin) rounded-lg border border-border bg-surface-raised p-4 text-text shadow-overlay outline-none transition-[transform,opacity] duration-(--duration-fast) ease-(--ease-out) data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0">
              <div className="mb-3 flex items-center justify-between gap-2">
                <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)} className={buttonStyles({ variant: "ghost", size: "icon" })}>
                  <ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden />
                </button>
                <p aria-live="polite" className="text-body font-semibold">
                  {monthFormat.format(monthStart)}
                </p>
                <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)} className={buttonStyles({ variant: "ghost", size: "icon" })}>
                  <ChevronRight className="size-5" strokeWidth={1.75} aria-hidden />
                </button>
              </div>
              <div role="grid" aria-labelledby={labelId} ref={gridRef} onKeyDown={onGridKeyDown} className="grid gap-1">
                <div role="row" className="grid grid-cols-7 text-caption font-medium text-text-muted">
                  {weekdays.map((w) => (
                    <div role="columnheader" key={w} className="grid h-8 place-items-center">
                      {w}
                    </div>
                  ))}
                </div>
                {Array.from({ length: 6 }, (_, week) => (
                  <div role="row" key={week} className="grid grid-cols-7 gap-1">
                    {days.slice(week * 7, week * 7 + 7).map((day) => {
                      const iso = toISO(day);
                      const inMonth = day.getUTCMonth() === monthStart.getUTCMonth();
                      const disabled = (min !== undefined && iso < min) || (max !== undefined && iso > max);
                      const selected = iso === value;
                      return (
                        <div role="gridcell" key={iso} aria-selected={selected || undefined} className="grid place-items-center">
                          <button
                            type="button"
                            data-date={iso}
                            tabIndex={iso === focusISO ? 0 : -1}
                            disabled={disabled}
                            aria-label={dayFormat.format(day)}
                            aria-current={iso === today ? "date" : undefined}
                            onClick={() => choose(iso)}
                            onFocus={() => setFocusISO(iso)}
                            className={cn(
                              "grid size-11 place-items-center rounded-md text-body tabular-nums outline-none transition-colors duration-(--duration-fast)",
                              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                              !inMonth && "text-text-muted",
                              inMonth && !selected && "text-text hover:bg-sunken",
                              selected && "bg-primary font-semibold text-primary-foreground",
                              iso === today && !selected && "font-semibold underline underline-offset-4",
                              disabled && "cursor-not-allowed opacity-50",
                            )}
                          >
                            {day.getUTCDate()}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {error ? (
        <p id={errorId} className="text-label font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
