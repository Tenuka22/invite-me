import { type Card, type Opening, openingOf } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { type CSSProperties, Fragment, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";

import { CoverSheet, CoverTitle, type Landing, coverFor } from "@/components/cover-art";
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
/** The longest a tap waits for the card to be drawn before the cover opens all the same. */
const WAIT_MS = 10_000;
/** How long what travels takes: `--first` in guest-cover.css. What rises with the card keeps step with it. */
const LAND_MS = 1900;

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

/** What an animation moves. The page may be in a frame, whose classes are not this window's, so `instanceof` can't tell. */
const movedBy = (move: Animation) => (move.effect as KeyframeEffect | null)?.target ?? null;

function PaperCover({ card, name, locale, onReveal, className, demo, page, opening }: { card: Card; name: string; locale?: string; onReveal?: () => void; page?: RefObject<HTMLIFrameElement | null>; className?: string; demo: boolean; opening: Exclude<Opening, "envelope" | "none"> }) {
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<"closed" | "opening" | "gone">("closed");
  /** The guest has tapped; the cover opens as soon as there is a card to uncover. */
  const [tapped, setTapped] = useState(false);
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
      {cover.more?.map(({ art }, i) => <Fragment key={i}>{art}</Fragment>)}
      {title}
    </>
  );
  const movers: readonly { art: ReactNode; lands?: Landing }[] = own && !Front ? [...(cover.clasp ? [{ art: typeof cover.clasp === "function" ? cover.clasp(card) : cover.clasp, lands: cover.lands }] : []), ...(cover.more ?? [])] : [];
  const [ways, setWays] = useState<readonly CSSProperties[]>([]);
  /** The card's own copies of what is on its way to them. Out of sight until it arrives, so there is only ever one. */
  const likes = useRef<readonly (HTMLElement | SVGElement)[]>([]);
  /** What moves them there, held still until then. */
  const held = useRef<readonly Animation[]>([]);
  const [landed, setLanded] = useState(false);
  /** Finds where each thing goes when it is needed, since the page fits itself to its words. */
  const measure = () => {
    const pageDocument = page ? page.current?.contentDocument : document;
    const box = root.current;
    if (!pageDocument || !box) return;
    // Its entrance is over: what the cover uncovers is the whole card, and it is measured where it stands.
    for (const move of pageDocument.getAnimations()) {
      if (movedBy(move)?.closest(".stage") && Number.isFinite(Number(move.effect?.getComputedTiming().endTime))) move.finish();
    }
    // The card may have been fitted while its entrance was still moving things. It fits itself again, at rest.
    pageDocument.defaultView?.dispatchEvent(new Event("resize"));
    const { clientWidth: w, clientHeight: h } = box;
    const k = Math.min(w / 390, h / 780);
    const found: (HTMLElement | SVGElement)[] = [];
    const starts: (HTMLElement | SVGElement)[] = [];
    const still: Animation[] = [];
    const rest = (move: Animation) => {
      move.pause();
      move.currentTime = 0;
      still.push(move);
    };
    setWays(
      movers.map(({ lands }) => {
        if (!lands) return {};
        const { on, side, from, hide, done } = lands;
        const [like] = [...pageDocument.querySelectorAll<HTMLElement | SVGElement>(on)]
          .filter((el) => !box.contains(el))
          .map((el) => ({ el, to: el.getBoundingClientRect() }))
          .filter(({ to }) => to.width > 0)
          .sort((a, b) => (side ? (side === "left" ? a.to.x - b.to.x : b.to.x - a.to.x) : b.to.width * b.to.height - a.to.width * a.to.height));
        if (!like) return {};
        const twin = (hide && like.el.closest<HTMLElement>(hide)) || like.el;
        found.push(twin);
        if (!done) starts.push(twin);
        // It may sway, or stand in something that does. It is measured at rest, and starts from there once it is landed on.
        for (const move of pageDocument.getAnimations()) {
          if (movedBy(move)?.contains(like.el) && move.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY) rest(move);
        }
        const to = like.el.getBoundingClientRect();
        const own = typeof from === "string" ? box.querySelector(from)?.getBoundingClientRect() : undefined;
        if (own) {
          // The box may itself be shown smaller, so back to its own pixels.
          const frame = box.getBoundingClientRect();
          const shown = w / frame.width;
          const x = (own.x + own.width / 2 - frame.x) * shown;
          const y = (own.y + own.height / 2 - frame.y) * shown;
          return { "--from": `${x}px ${y}px`, "--dx": `${to.x + to.width / 2 - x}px`, "--dy": `${to.y + to.height / 2 - y}px`, "--sx": to.width / (own.width * shown), "--sy": to.height / (own.height * shown) } as CSSProperties;
        }
        if (typeof from === "string") return {};
        const x = w / 2 + (from.x + from.w / 2 - 195) * k;
        const y = cover.foot ? h - (780 - from.y - from.h / 2) * k : h / 2 + (from.y + from.h / 2 - 390) * k;
        return { "--from": `${x}px ${y}px`, "--dx": `${to.x + to.width / 2 - x}px`, "--dy": `${to.y + to.height / 2 - y}px`, "--sx": to.width / (from.w * k), "--sy": to.height / (from.h * k) } as CSSProperties;
      }),
    );
    for (const el of found) el.style.visibility = "hidden";
    // What turns there stands as it does on the cover until it is landed on.
    for (const el of starts) for (const move of el.getAnimations({ subtree: true })) rest(move);
    likes.current = found;
    held.current = still;
  };
  /** Whether the card is drawn, with the pictures of everything the cover's own things travel to. Without them they have nowhere to go. */
  const ready = () => {
    const pageDocument = page ? page.current?.contentDocument : document;
    if (!pageDocument?.querySelector(".stage-art > *")) return false;
    return movers.every(
      ({ lands }) =>
        !lands ||
        [...pageDocument.querySelectorAll(lands.on)].some(
          (el) => !root.current?.contains(el) && el.getBoundingClientRect().width > 0 && [el, ...el.querySelectorAll("img")].every((picture) => !("complete" in picture) || picture.complete),
        ),
    );
  };
  useEffect(() => {
    if (!tapped) return;
    const until = performance.now() + WAIT_MS;
    let next = 0;
    const look = () => {
      if (!ready() && performance.now() < until) {
        next = requestAnimationFrame(look);
        return;
      }
      measure();
      setStage("opening");
    };
    look();
    return () => cancelAnimationFrame(next);
    // biome-ignore lint/correctness/useExhaustiveDependencies: the tap alone starts the wait
  }, [tapped]);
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
    const box = root.current;
    const over = own && !still && cover.rises && box ? [...((page ? page.current?.contentDocument : document)?.querySelectorAll(cover.rises) ?? [])] : [];
    // In step with `cover-roll`, which takes the front away behind the card's upper edge.
    const rising = over.map((el) => el.animate([{ translate: `0 ${box!.clientHeight}px` }, { translate: "0 0" }], { ...(cover.last ? { duration: 900, delay: LAND_MS } : { duration: LAND_MS, delay: 150 }), easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "backwards" }));
    const show = () => {
      for (const el of likes.current) el.style.visibility = "";
      for (const move of held.current) move.play();
      likes.current = [];
      held.current = [];
    };
    // The flight starts a few frames after the tap, later still on a slow phone. The card's copy takes over when it is over, not by the clock.
    let left = false;
    const flights = still || !box ? [] : [...box.querySelectorAll(".guest-clasp")].flatMap((el) => el.getAnimations());
    void Promise.all(flights.map((flight) => flight.finished)).then(
      () => {
        if (left) return;
        show();
        setLanded(true);
      },
      () => {},
    );
    return () => {
      show();
      left = true;
      for (const move of rising) move.cancel();
      window.clearTimeout(uncover);
      window.clearTimeout(gone);
    };
    // biome-ignore lint/correctness/useExhaustiveDependencies: a change to the card must not start the opening again
  }, [stage, Front]);

  if (stage === "gone") return null;
  const open = stage === "opening";
  return (
    <div
      lang={locale === "si" ? "si" : "en"}
      ref={root}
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
      {movers.map(({ art, lands }, i) =>
        landed && lands ? null : (
          <section key={i} aria-hidden className="guest-layer guest-clasp" style={ways[i]}>
            {cover.solid ? (
              art
            ) : (
              <CoverSheet foot={cover.foot}>
                {art}
                {cover.printed === "clasp" ? title : null}
              </CoverSheet>
            )}
          </section>
        ),
      )}
      {demo ? null : (
        // The whole cover opens it; the label says whose it is and shows where to press.
        <button type="button" onClick={() => setTapped(true)} disabled={tapped} aria-busy={tapped && !open} aria-label={`${words.from(invitationTitle(card))}. ${words.button}`} className={cn("group absolute inset-0 grid cursor-pointer items-end justify-items-center px-5 outline-none transition-transform duration-500 ease-in", Front ? "pb-[max(0.5rem,env(safe-area-inset-bottom))]" : "pb-[max(0.9rem,env(safe-area-inset-bottom))]", open && "translate-y-32")}>
          <span className={cn("flex max-w-full items-center gap-4 rounded-full bg-[#fdf9ee] py-1.5 pl-6 pr-1.5 text-[#12392a] shadow-overlay outline-offset-4 outline-white group-focus-visible:outline-2", tapped && !open && "animate-pulse motion-reduce:animate-none")}>
            <span className="min-w-0 truncate font-ceremony text-lead">{name}</span>
            <span className={cn("inline-flex shrink-0 items-center rounded-full px-6 text-body font-bold", Front ? "min-h-10" : "min-h-12")} style={{ background: cover.button, color: "#fffaf0" }}>{words.button}</span>
          </span>
        </button>
      )}
    </div>
  );
}
