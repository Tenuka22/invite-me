import { AdaptiveStepper, AdaptiveStepperDecrement, AdaptiveStepperIncrement, AdaptiveStepperValue } from "@invite-me/ui/beui/adaptive-stepper";
import { useEffect, useRef } from "react";

/** Holding a button this long starts it repeating, so 30 seats is one long press. */
const HOLD_MS = 400;
const REPEAT_MS = 80;

/** A stepper for small counts such as seats. The buttons split off from the number, and close up at either end. */
export function NumberField({ value, onValueChange, min = 1, max = 50, step = 1, label, className }: { value: number; onValueChange: (value: number) => void; min?: number; max?: number; /** How much one press adds. */ step?: number; label: string; className?: string }) {
  const now = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const repeated = useRef(false);
  useEffect(() => {
    now.current = value;
  }, [value]);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  const hold = (by: 1 | -1) => ({
    onPointerDown: () => {
      repeated.current = false;
      stop();
      const tick = () => {
        const next = now.current + by * step;
        if (next < min || next > max) return;
        repeated.current = true;
        now.current = next;
        onValueChange(next);
        timer.current = setTimeout(tick, REPEAT_MS);
      };
      timer.current = setTimeout(tick, HOLD_MS);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    // The click that ends a long press has already counted.
    onClick: (event: { preventDefault: () => void; detail: number }) => {
      if (event.detail > 0 && repeated.current) event.preventDefault();
    },
  });
  return (
    <AdaptiveStepper value={value} onValueChange={onValueChange} min={min} max={max} step={step} aria-label={label} className={className}>
      <AdaptiveStepperDecrement aria-label={`Fewer: ${label}`} {...hold(-1)} />
      <AdaptiveStepperValue />
      <AdaptiveStepperIncrement aria-label={`More: ${label}`} {...hold(1)} />
    </AdaptiveStepper>
  );
}
