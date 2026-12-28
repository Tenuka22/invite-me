import { type Card, type Opening, openingOf } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { type CSSProperties, Fragment, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";

import { CoverSheet, CoverTitle, coverFor } from "@/components/cover-art";
import { Envelope, EnvelopeScene, WORDS } from "@/components/envelope";
import { invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import "./guest-cover.css";

/** What hosts and guests call each opening. */
export const OPENING_LABEL: Record<Opening, string> = {
  own: "Its own",
  doors: "Doors",
  book: "Book",
  lift: "Lift",
  envelope: "Envelope",
  none: "No cover",
};

/** The page is told once the clasp is off and the rest begins to open; the cover is taken away when it is out of sight. */
const UNCOVER_MS = 600;
const GONE_MS = 3200;

/**
 * The closed invitation the guest meets first. Its opening is the host's choice, or the design's own.
 * The page itself lies under it from the start; `onReveal` fires as the cover starts to part. `demo` shows the cover
 * as a tile: it opens on hover and takes no taps.
 */
export function GuestCover({ card, name, locale, onReveal, className, demo = false, page }: { card: Card; name: string; locale?: string; onReveal?: () => void; /** The page under the cover, when it is in a frame of its own. */ page?: RefObject<HTMLIFrameElement | null>; className?: string; demo?: boolean }) {
  const opening = openingOf(card);
  if (opening === "none") return null;
  if (opening === "envelope") {
    if (demo) return <Envelope card={card} name={name} className={cn("relative w-full", className)} />;
    return <EnvelopeScene card={card} name={name} locale={locale} onReveal={onReveal ?? noop} className={className} />;
  }
  return <PaperCover card={card} name={name} locale={locale} onReveal={onReveal} className={className} demo={demo} page={page} opening={opening} />;
}

const noop = () => {};

function PaperCover({ card, name, locale, onReveal, className, demo, page, opening }: { card: Card; name: string; locale?: string; onReveal?: () => void; page?: RefObject<HTMLIFrameElement | null>; className?: string; demo: boolean; opening: Exclude<Opening, "envelope" | "none"> }) {
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<"closed" | "opening" | "gone">("closed");
  // The reveal callback may change identity while the cover moves; it must not restart the timers.
  const reveal = useRef(onReveal);
  reveal.current = onReveal;
  const words = WORDS[locale === "si" ? "si" : "en"];
  const cover = coverFor(card);
  const title = <CoverTitle card={card} cover={cover} words={words.invited} />;
  const own = opening === "own";
  const Front = own ? cover.front : undefined;
  // Its own opening moves each drawing by itself. The host's other choices open the whole front as one sheet.
  const whole = (
    <>
      {cover.layers.map((layer, i) => <Fragment key={i}>{layer}</Fragment>)}
      {cover.clasp}
      {title}
    </>
  );
  /** Where the clasp has to go to lie on its like on the page: measured when it is needed, since the page fits itself to its words. */
  const landing = (): CSSProperties => {
    const { lands, foot } = cover;
    const pageDocument = page ? page.current?.contentDocument : document;
    const box = root.current;
    if (!own || !lands || !pageDocument || !box) return {};
    const [to] = [...pageDocument.querySelectorAll(lands.on)]
      .filter((el) => !box.contains(el))
      .map((el) => el.getBoundingClientRect())
      .sort((a, b) => b.width * b.height - a.width * a.height);
    if (!to?.width) return {};
    const { clientWidth: w, clientHeight: h } = box;
    const k = Math.min(w / 390, h / 780);
    const { from } = lands;
    const x = w / 2 + (from.x + from.w / 2 - 195) * k;
    const y = foot ? h - (780 - from.y - from.h / 2) * k : h / 2 + (from.y + from.h / 2 - 390) * k;
    return { "--from": `${x}px ${y}px`, "--dx": `${to.x + to.width / 2 - x}px`, "--dy": `${to.y + to.height / 2 - y}px`, "--sx": to.width / (from.w * k), "--sy": to.height / (from.h * k) } as CSSProperties;
  };
  const [land, setLand] = useState<CSSProperties>({});
  const halves = own && cover.printed === "halves";
  const drawings = cover.layers.map((layer, i) => (
    <Fragment key={i}>
      {layer}
      {cover.printed === i ? title : null}
    </Fragment>
  ));
  const layers: readonly ReactNode[] = own ? (Front ? [] : cover.cut ? Array(cover.cut).fill(drawings[0]) : drawings) : Array(opening === "doors" ? 2 : 1).fill(whole);

  useEffect(() => {
    if (stage !== "opening") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const uncover = window.setTimeout(() => reveal.current?.(), still || Front ? 0 : UNCOVER_MS);
    const gone = window.setTimeout(() => setStage("gone"), still ? 0 : GONE_MS);
    return () => {
      window.clearTimeout(uncover);
      window.clearTimeout(gone);
    };
  }, [stage, Front]);

  if (stage === "gone") return null;
  const open = stage === "opening";
  return (
    <div
      lang={locale === "si" ? "si" : "en"}
      ref={root}
      style={land}
      data-way={own ? card.preset : opening}
      data-cut={own ? (cover.cut === 2 ? "halves" : undefined) : opening === "doors" ? "halves" : undefined}
      data-open={open || undefined}
      data-demo={demo || undefined}
      className={cn("guest-cover z-40 overflow-hidden", className ?? "fixed inset-0", open && "pointer-events-none")}
    >
      {demo ? (
        <div className="guest-scene">
          {Front ? <Front card={card} /> : <InvitationThumb card={card} size="lg" className="guest-picture" />}
        </div>
      ) : null}
      {layers.map((layer, i) => (
        <section key={i} aria-hidden className="guest-layer" style={{ "--i": i } as CSSProperties}>
          <CoverSheet foot={cover.foot}>
            {layer}
            {halves && i < 2 ? <g style={{ clipPath: i ? "inset(-999px -999px -999px 50%)" : "inset(-999px 50% -999px -999px)" }}>{title}</g> : null}
          </CoverSheet>
        </section>
      ))}
      {own && !Front && cover.clasp ? (
        <section aria-hidden className="guest-layer guest-clasp">
          <CoverSheet foot={cover.foot}>
            {cover.clasp}
            {cover.printed === "clasp" ? title : null}
          </CoverSheet>
        </section>
      ) : null}
      {demo ? null : (
        // The whole cover opens it; the label says whose it is and shows where to press.
        <button type="button" onClick={() => {
            setLand(landing());
            setStage("opening");
          }} disabled={open} aria-label={`${words.from(invitationTitle(card))}. ${words.button}`} className={cn("group absolute inset-0 grid cursor-pointer items-end justify-items-center px-5 outline-none transition-transform duration-500 ease-in", Front ? "pb-[max(0.5rem,env(safe-area-inset-bottom))]" : "pb-[max(0.9rem,env(safe-area-inset-bottom))]", open && "translate-y-32")}>
          <span className="flex max-w-full items-center gap-4 rounded-full bg-[#fdf9ee] py-1.5 pl-6 pr-1.5 text-[#12392a] shadow-overlay outline-offset-4 outline-white group-focus-visible:outline-2">
            <span className="min-w-0 truncate font-ceremony text-lead">{name}</span>
            <span className={cn("inline-flex shrink-0 items-center rounded-full px-6 text-body font-bold", Front ? "min-h-10" : "min-h-12")} style={{ background: cover.button, color: "#fffaf0" }}>{words.button}</span>
          </span>
        </button>
      )}
    </div>
  );
}
