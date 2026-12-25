import type { Card } from "@invite-me/api/invites/card";
import { Button, Select } from "@invite-me/ui/components";
import { useFocusTrap } from "@invite-me/ui/beui/lib/hooks/use-focus-trap";
import { useScrollLock } from "@invite-me/ui/beui/lib/scroll-lock";
import { EASE_DRAWER, EASE_OUT } from "@invite-me/ui/lib/ease";
import { RotateCcw, X } from "lucide-react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { EnvelopeScene } from "@/components/envelope";
import { SAMPLE_PARTY } from "@/presets/sample";
import { useParties } from "@/lib/use-parties";

const SAMPLE = "sample";

/** The invitation exactly as a family gets it: their envelope, then the working page. Replies here go nowhere. */
export function GuestPreview({ eventId, card, open, onOpenChange }: { eventId: string; card: Card; open: boolean; onOpenChange: (open: boolean) => void }) {
  const close = () => onOpenChange(false);
  return typeof document === "undefined"
    ? null
    : createPortal(
        <AnimatePresence>
          {open ? <PreviewScreen key="preview" onClose={close}><Preview eventId={eventId} card={card} onClose={close} /></PreviewScreen> : null}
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
      className="fixed inset-0 z-(--z-modal) flex flex-col bg-sunken text-text outline-none"
    >
      {children}
    </motion.div>
  );
}

function Preview({ eventId, card, onClose }: { eventId: string; card: Card; onClose: () => void }) {
  const parties = useParties(eventId).data;
  const [who, setWho] = useState(SAMPLE);
  const [run, setRun] = useState(0);
  const families = parties?.filter((p) => !p.revoked) ?? [];
  const party = families.find((p) => p.id === who) ?? SAMPLE_PARTY;
  return (
    <>
      <div className="flex shrink-0 items-center gap-2 px-3 py-2">
        <Select
          aria-label="See it as"
          value={who}
          onValueChange={(id) => {
            setWho(id);
            setRun((n) => n + 1);
          }}
          options={[{ value: SAMPLE, label: "As a sample family" }, ...families.map((p) => ({ value: p.id, label: `As ${p.displayName}` }))]}
          className="min-w-0 flex-1 md:max-w-72"
        />
        <Button variant="secondary" size="icon" aria-label="Seal the envelope and start again" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw className="size-5" strokeWidth={1.75} aria-hidden />
        </Button>
        <Button variant="secondary" size="icon" aria-label="Close preview" className="md:ml-auto" onClick={onClose}>
          <X className="size-5" strokeWidth={1.75} aria-hidden />
        </Button>
      </div>
      <div className="grid min-h-0 flex-1 place-items-center md:pb-4">
        <div className="relative size-full overflow-hidden bg-background md:h-[min(100%,52.75rem)] md:w-[24.375rem] md:rounded-xl md:shadow-overlay">
          <LivePage key={run} card={card} party={party} />
        </div>
      </div>
      <p className="shrink-0 px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 text-center text-label text-text-muted">Try it. Answers given here aren't saved.</p>
    </>
  );
}

type Party = { displayName: string; ageGroup: unknown; seats: number; seatLabel: string | null; rules: string | null; locale?: string };

function LivePage({ card, party }: { card: Card; party: Party }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const content = useMemo(() => ({ type: "invite-preview", card, party: { displayName: party.displayName, ageGroup: party.ageGroup, seats: party.seats, seatLabel: party.seatLabel, rules: party.rules, locale: party.locale } }), [card, party]);
  useEffect(() => {
    const send = () => frame.current?.contentWindow?.postMessage(content, window.location.origin);
    const onReady = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow && event.data?.type === "invite-preview-ready") send();
    };
    window.addEventListener("message", onReady);
    send();
    return () => window.removeEventListener("message", onReady);
  }, [content]);
  // The page boots behind the envelope; its opening starts when the card comes out.
  const play = useCallback(() => frame.current?.contentWindow?.postMessage({ type: "invite-preview-play" }, window.location.origin), []);
  return (
    <>
      <iframe ref={frame} title={`Invitation for ${party.displayName}`} src={`/preview/${card.preset}`} className="ph-no-capture absolute inset-0 size-full border-0" />
      <EnvelopeScene card={card} name={party.displayName} locale={party.locale} onReveal={play} className="absolute" />
    </>
  );
}
