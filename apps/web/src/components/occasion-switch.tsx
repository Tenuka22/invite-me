import { type Occasion, OCCASIONS } from "@invite-me/api/invites/card";
import { SPRING_LAYOUT } from "@invite-me/ui/lib/ease";
import { cn } from "@invite-me/ui/lib/utils";
import { CakeSlice, type LucideIcon, HeartHandshake } from "lucide-react";
import { motion } from "motion/react";
import { useId } from "react";

const CHOICES: Record<Occasion, { label: string; icon: LucideIcon }> = {
  wedding: { label: "Weddings", icon: HeartHandshake },
  birthday: { label: "Birthdays", icon: CakeSlice },
};

/** Which celebration's designs are shown. A solid pill, so it reads on any colour; the dark thumb slides across. */
export function OccasionSwitch({ value, onChange, className }: { value: Occasion; onChange: (value: Occasion) => void; className?: string }) {
  const thumb = useId();
  return (
    <div role="group" aria-label="Occasion" className={cn("flex w-full max-w-xs rounded-full bg-surface p-1 text-text shadow-raised", className)}>
      {OCCASIONS.map((occasion) => {
        const { label, icon: Icon } = CHOICES[occasion];
        const on = value === occasion;
        return (
          <button
            key={occasion}
            type="button"
            aria-pressed={on}
            onClick={() => !on && onChange(occasion)}
            className={cn("relative inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-label font-bold outline-none transition-[color,scale] duration-(--duration-base) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring active:scale-95", on ? "text-primary-foreground" : "hover:bg-sunken")}
          >
            {on ? <motion.span layoutId={thumb} transition={SPRING_LAYOUT} className="absolute inset-0 rounded-full bg-primary" /> : null}
            <Icon className="relative size-5" strokeWidth={1.75} aria-hidden />
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
