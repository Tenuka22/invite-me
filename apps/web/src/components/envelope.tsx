import type { Card } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { type CSSProperties, useEffect, useState } from "react";

import { BrandMark } from "@/components/betel";
import { invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { fieldFor } from "@/presets/thumbs";
import "./envelope.css";

const FLAP = "M0 0H700L386 294Q350 326 314 294L0 0Z";

/** An envelope with the invitation in it, lined in a colour from the design. `name` is written on the front. */
export function Envelope({ card, name, open = false, className }: { card: Card; name: string; open?: boolean; className?: string }) {
  return (
    <div className={cn("envelope", className)} data-open={open || undefined} style={{ "--lining": fieldFor(card.preset, card.look) } as CSSProperties}>
      <div className="envelope-back" />
      <div className="envelope-slot" aria-hidden>
        <div className="envelope-card">
          <InvitationThumb card={card} className="w-full" />
        </div>
      </div>
      <svg viewBox="0 0 700 500" aria-hidden className="envelope-front">
        <path d="M0 0L300 250Q350 296 350 330L350 500H14Q0 500 0 486Z" fill="color-mix(in oklab, var(--env) 97%, black)" />
        <path d="M700 0L400 250Q350 296 350 330L350 500H686Q700 500 700 486Z" fill="color-mix(in oklab, var(--env) 93%, black)" />
        <path d="M4 494L306 262Q350 230 394 262L696 494Q692 500 684 500H16Q8 500 4 494Z" fill="var(--env)" stroke="rgb(255 255 255 / 0.8)" strokeWidth="1.5" />
      </svg>
      <div className="envelope-flap" aria-hidden>
        <svg viewBox="0 0 700 310" preserveAspectRatio="none">
          <path d={FLAP} fill="color-mix(in oklab, var(--env) 96%, white)" />
          <path d="M350 311Q332 311 314 294L0 0" fill="none" stroke="rgb(255 255 255 / 0.75)" strokeWidth="2" />
        </svg>
        <svg viewBox="0 0 700 310" preserveAspectRatio="none" className="envelope-inside">
          <g transform="matrix(1 0 0 -1 0 310)">
            <path d={FLAP} fill="var(--env)" />
            <path d="M26 0H674L380 276Q350 302 320 276Z" fill="var(--lining)" />
          </g>
        </svg>
      </div>
      <span className="envelope-seal wax" aria-hidden>
        <BrandMark className="size-[58%]" />
      </span>
      <p className="absolute inset-x-[8%] bottom-[7%] z-[3] line-clamp-1 text-center font-ceremony text-[max(0.875rem,5.4cqw)] leading-tight text-[#17362a]">{name}</p>
    </div>
  );
}

/** From the tap: the flap lifts, the card rises, and the page takes over. */
const REVEAL_MS = 1500;
const LEAVE_MS = 900;

export const WORDS = {
  en: { invited: "You are invited", from: (couple: string) => `An invitation from ${couple}`, open: "Open your invitation", button: "Open" },
  si: { invited: "ඔබට ආරාධනා", from: (couple: string) => `${couple} වෙතින් ආරාධනාවක්`, open: "ඔබගේ ආරාධනා පත විවෘත කරන්න", button: "විවෘත කරන්න" },
} as const;

/**
 * The moment before the invitation: a sealed envelope with the family's name. One tap anywhere opens it.
 * `onReveal` fires when the card is out, so the real page can start behind the fading table.
 */
export function EnvelopeScene({ card, name, locale, onReveal, className }: { card: Card; name: string; locale?: string; onReveal: () => void; className?: string }) {
  const [stage, setStage] = useState<"sealed" | "opening" | "leaving" | "gone">("sealed");
  const words = WORDS[locale === "si" ? "si" : "en"];
  useEffect(() => {
    if (stage === "sealed" || stage === "gone") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => {
        if (stage === "opening") onReveal();
        setStage(stage === "opening" ? "leaving" : "gone");
      },
      still ? 0 : stage === "opening" ? REVEAL_MS : LEAVE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [stage, onReveal]);
  if (stage === "gone") return null;
  const open = stage !== "sealed";
  return (
    <div lang={locale === "si" ? "si" : "en"} data-leaving={stage === "leaving" || undefined} className={cn("envelope-scene inset-0 z-40 overflow-hidden bg-background text-text", stage === "leaving" && "pointer-events-none", className ?? "fixed")}>
      <button type="button" onClick={() => setStage("opening")} disabled={open} className="grid size-full cursor-pointer content-center justify-items-center gap-10 px-6 text-center outline-none">
        <span className={cn("text-pretty text-lead text-text-muted transition-opacity duration-(--duration-slow)", open && "opacity-0")}>{words.from(invitationTitle(card))}</span>
        <span className={cn("block w-full max-w-md transition-[translate] duration-1000 ease-(--ease-out)", open && "translate-y-[12vh]")}>
          <Envelope card={card} name={name} open={open} />
        </span>
        <span className={cn("key key-areca inline-flex min-h-13 items-center rounded-md px-7 text-body font-bold text-white transition-opacity", open && "opacity-0")}>{words.open}</span>
      </button>
    </div>
  );
}
