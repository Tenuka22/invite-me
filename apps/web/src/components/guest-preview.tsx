import { type Card, type Opening, openingOf } from "@invite-me/api/invites/card";
import { placeOf } from "@invite-me/api/invites/hall";
import { Button, Select, SegmentedControl } from "@invite-me/ui/components";
import { useFocusTrap } from "@invite-me/ui/beui/lib/hooks/use-focus-trap";
import { useScrollLock } from "@invite-me/ui/beui/lib/scroll-lock";
import { WIDE, useMediaQuery } from "@invite-me/ui/lib/hooks/use-media-query";
import { EASE_DRAWER, EASE_OUT } from "@invite-me/ui/lib/ease";
import { RotateCcw, X } from "lucide-react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { type CSSProperties, type ReactNode, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { OPENING_LABEL } from "@/components/guest-cover";
import { LiveDesign, type Screen } from "@/components/live-design";
import { useParties } from "@/lib/use-parties";
import { useHall } from "@/lib/use-tables";
import { SAMPLE_PARTY } from "@/presets/sample";
import { fieldFor } from "@/presets/thumbs";

const SAMPLE = "sample";
const OPENING_OPTIONS = (Object.keys(OPENING_LABEL) as Opening[]).map((value) => ({ value, label: OPENING_LABEL[value] }));
const SCREEN_OPTIONS = [
  { value: "phone", label: "Phone" },
  { value: "computer", label: "Computer" },
];

/** The invitation exactly as a family gets it: the cover, then the working page. Replies here go nowhere. */
export function GuestPreview({ eventId, card, open, onOpenChange, onKeep }: { eventId: string; card: Card; open: boolean; onOpenChange: (open: boolean) => void; /** Puts the opening being tried on the card. */ onKeep: (opening: Opening) => void }) {
  const close = () => onOpenChange(false);
  return typeof document === "undefined"
    ? null
    : createPortal(
        <AnimatePresence>
          {open ? <PreviewScreen key="preview" onClose={close}><Preview eventId={eventId} card={card} onClose={close} onKeep={onKeep} /></PreviewScreen> : null}
        </AnimatePresence>,
        document.body,
      );
}

function PreviewScreen({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  useFocusTrap(present, panel, { onEscape: onClose });
  useScrollLock(present);
  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label="Preview as a guest"
      tabIndex={-1}
      inert={!present}
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 32, transition: { duration: 0.2, ease: EASE_OUT } }}
      transition={{ duration: 0.35, ease: EASE_DRAWER }}
      className="fixed inset-0 z-(--z-modal) flex flex-col bg-background text-text outline-none"
    >
      {children}
    </motion.div>
  );
}

function Preview({ eventId, card, onClose, onKeep }: { eventId: string; card: Card; onClose: () => void; onKeep: (opening: Opening) => void }) {
  const parties = useParties(eventId).data;
  const wide = useMediaQuery(WIDE);
  const [who, setWho] = useState(SAMPLE);
  const [run, setRun] = useState(0);
  const [screen, setScreen] = useState<Screen>("phone");
  const [opening, setOpening] = useState<Opening>(openingOf(card));
  const families = parties?.filter((p) => !p.revoked) ?? [];
  const hall = useHall(eventId).data;
  const family = families.find((p) => p.id === who);
  const party = useMemo(() => {
    if (family) return { ...family, table: hall && family.seatLabel ? placeOf(hall, family.seatLabel) : null };
    // The sample family sits at the host's own first table, once there is one.
    const first = hall?.tables[0]?.label;
    return hall && first ? { ...SAMPLE_PARTY, seatLabel: first, table: placeOf(hall, first) } : SAMPLE_PARTY;
  }, [family, hall]);
  const shown = useMemo<Card>(() => ({ ...card, opening }), [card, opening]);
  const again = () => setRun((n) => n + 1);
  const design = (on: Screen) => <LiveDesign card={shown} name={`The invitation for ${party.displayName}`} party={party} screen={on} run={run} />;
  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center gap-2 bg-surface px-3 py-2 md:px-4">
        <Select
          aria-label="See it as"
          value={who}
          onValueChange={(id) => {
            setWho(id);
            again();
          }}
          options={[{ value: SAMPLE, label: "As a sample family" }, ...families.map((p) => ({ value: p.id, label: `As ${p.displayName}` }))]}
          className="min-w-0 flex-1 md:max-w-64"
        />
        <Select
          aria-label="How it opens"
          value={opening}
          onValueChange={(value) => {
            setOpening(value as Opening);
            again();
          }}
          options={OPENING_OPTIONS}
          className="min-w-0 flex-1 md:max-w-44"
        />
        {opening !== openingOf(card) ? <Button onClick={() => onKeep(opening)}>Keep this opening</Button> : null}
        <div className="ml-auto flex items-center gap-2">
          <Button variant="secondary" size={wide ? "md" : "icon"} aria-label="Play again" icon={<RotateCcw className="size-5" strokeWidth={1.75} aria-hidden />} onClick={again}>
            {wide ? "Play again" : null}
          </Button>
          <Button variant="secondary" size="icon" aria-label="Close preview" onClick={onClose}>
            <X className="size-5" strokeWidth={1.75} aria-hidden />
          </Button>
        </div>
      </div>
      <div className="on-field flex min-h-0 flex-1 flex-col items-center justify-center gap-4 bg-(--field) px-4 py-4 transition-colors duration-700" style={{ "--field": fieldFor(card.preset, card.look) } as CSSProperties}>
        {wide ? (
          // Both together: what most families see on their phone, and what an uncle sees at his desk.
          <div className="flex w-full items-center justify-center gap-[4vw]">
            <Device screen="phone">{design("phone")}</Device>
            <Device screen="computer">{design("computer")}</Device>
          </div>
        ) : (
          <>
            <SegmentedControl aria-label="Screen" value={screen} onValueChange={(value) => setScreen(value as Screen)} options={SCREEN_OPTIONS} className="w-full max-w-xs text-text" />
            <Device screen={screen}>{design(screen)}</Device>
          </>
        )}
        <p className="shrink-0 text-center text-label">Press the invitation to open it. Answers given here aren't saved.</p>
      </div>
    </>
  );
}

/** A thin dark edge round the screen, and a foot under the computer. Sized to leave room for the other one. */
function Device({ screen, children }: { screen: Screen; children: ReactNode }) {
  if (screen === "phone") return <div className="w-[min(78vw,calc((100dvh-15rem)/2))] shrink-0 overflow-hidden rounded-[1.75rem] border-6 border-[#101a16] bg-[#101a16] shadow-overlay md:w-[min(24vw,calc((100dvh-10rem)/2))]">{children}</div>;
  return (
    <div className="grid w-full justify-items-center md:w-[min(62vw,calc((100dvh-13rem)*1.6))]">
      <div className="w-full overflow-hidden rounded-xl border-6 border-[#101a16] bg-[#101a16] shadow-overlay">{children}</div>
      <div aria-hidden className="h-8 w-[16%] bg-[#101a16] [clip-path:polygon(12%_0,88%_0,100%_100%,0_100%)]" />
      <div aria-hidden className="h-1.5 w-[26%] rounded-full bg-[#101a16]" />
    </div>
  );
}
