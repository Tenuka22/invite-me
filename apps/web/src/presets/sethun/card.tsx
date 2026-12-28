import { type Card, cardDateParts, hostBlock } from "@invite-me/api/invites/card";
import {
  type ButtonHTMLAttributes,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { mapsLinkFor } from "../calendar";
import { formatTimeFor, timeRangeFor, useCopy } from "../copy";
import { calm } from "../guest-kit";
import { SETHUN } from "../makers";
import { GuestStage } from "../stage";
import { TableMark } from "../table-mark";
import type { GuestPageProps, GuestPartyView } from "../types";
import "./sethun.css";

/*
 * The frame of Sethun's four cards. Each card is a fixed stage, 375 x 812 on a phone and 1440 x 900 on a computer,
 * scaled to fit its box, and drawn from one function of time: `frame(seconds)`. The card opens at `OPEN`, so a time in
 * a card's read-me plus 1.1 is its time in code.
 */
export const OPEN = 1.1;

export type Layout = {
  wide: boolean;
  /**
   * The stage's own width and height, in card pixels. It has the shape of its box and is never smaller than the
   * design (`DESIGN`): one of the two is the design's size and the other is that or larger.
   */
  VW: number;
  VH: number;
  /** Canvas pixels per card pixel. */
  DS: number;
};

/** A computer stage this high has a tablet-shaped box: it carries `is-tall`, and a design may set its words larger. */
export const TALL = 1200;

/** The sizes Sethun drew the cards at. Positions in a card are worked out from these and grow with the stage. */
export const DESIGN = { phone: { w: 375, h: 812 }, wide: { w: 1440, h: 900 } } as const;

/** Everything a card says, from the host's data, in the card's case. Blank when the host left it out. */
export type Words = {
  names: readonly [string, string];
  /** None, one or two hosts. */
  hosts: string[];
  /** What stands between two hosts ("together with"); blank unless there are two. */
  connector: string;
  request: string;
  occasion: string;
  weekday: string;
  day: string;
  month: string;
  year: string;
  /** "Saturday, 23 January 2027" */
  dateLine: string;
  /** The wedding's date, `YYYY-MM-DD`. */
  iso: string;
  /** "9:30 AM to 2:30 PM" */
  time: string;
  events: { label: string; time: string }[];
  venue: string;
  city: string;
  /** The venue's Google Maps link; blank in previews. */
  map: string;
  guest: string;
  /** "4 seats", blank for one. */
  seats: string;
  /** "Hall B, table 4" */
  seatLabel: string;
};

/** Seconds since the tap, plus `OPEN`; `still` draws the finished card without movement. */
export type Frame = (t: number, still: boolean) => void;

export type BuildContext = {
  /** The card's stage. */
  root: HTMLElement;
  /** The element marked `data-el="name"` inside this card. */
  el: <T extends Element = HTMLElement>(name: string) => T;
  layout: Layout;
  words: Words;
};

type Buttons = {
  /** Spread on the card's "Will you attend?" button: its words, label and action. */
  cta: ButtonHTMLAttributes<HTMLButtonElement>;
  /** Spread on the card's "i" button. */
  info: ButtonHTMLAttributes<HTMLButtonElement>;
  /** Spread on a second round button, on the other side: the guest's table. Null for a guest without one. */
  table: ButtonHTMLAttributes<HTMLButtonElement> | null;
};

export type Design = {
  /** Sets the `sx-<id>` class on the card and `tone-<id>` on its sheets. */
  id: string;
  /** The card's markup for a layout. Elements the drawing needs carry `data-el`; texts that come in carry `data-in`. */
  render: (parts: { layout: Layout; words: Words; buttons: Buttons }) => ReactNode;
  /** Measures the names, places the layers and returns the frame function. Runs again when the layout or words change. */
  build: (ctx: BuildContext) => Promise<Frame>;
  /** Card time (seconds) when the last button has come in. The buttons press from then. */
  liveAt: number;
  /** Faces loaded from elsewhere, like General Sans from Fontshare. */
  stylesheets?: readonly string[];
  /** The box shape (width over height) from which the computer layout is used; 1.1 when left out. */
  wideFrom?: number;
};

/**
 * General Sans 500 and 600, from Fontshare (Indian Type Foundry). Its licence keeps it out of this repository, as the
 * cards ask; host it here only after reading https://www.fontshare.com/licenses.
 */
export const GENERAL_SANS =
  "https://api.fontshare.com/v2/css?f[]=general-sans@500,600&display=swap";

/** Letters each card has a face for. Names in other letters would be set in a fallback face. */
const LATIN = "\\u0020-\\u007E\\u00A0-\\u00FF\\u2019";
export const SINHALA = "\\u0D80-\\u0DFF\\u200C\\u200D";
export const TAMIL = "\\u0B80-\\u0BFF";

/** A `Preset.supports` that allows Latin names and the extra ranges given. */
export function namesIn(...ranges: string[]) {
  const letters = new RegExp(`^[${LATIN}${ranges.join("")}]*$`, "u");
  return ({ name1, name2 }: { name1: string; name2: string }) =>
    letters.test(name1) && letters.test(name2);
}

/** The card is written in English for now, so its words are always English. */
export function wordsFor(card: Card, party: GuestPartyView, lite: boolean): Words {
  const host = hostBlock(card);
  const date = cardDateParts(card.date);
  const weekday = calm(date.weekday, "names");
  const month = calm(date.month, "names");
  return {
    names: [calm(card.name1, "names"), calm(card.name2, "names")],
    hosts: host.hosts.map((h) => calm(h, "names")),
    connector: calm(host.connector, "sentence"),
    request: calm(host.request, "sentence"),
    occasion: calm(host.occasion, "sentence"),
    weekday,
    day: date.day,
    month,
    year: date.year,
    dateLine: `${weekday}, ${date.day} ${month} ${date.year}`,
    iso: card.date,
    time: timeRangeFor(card, "en"),
    events: card.subEvents
      .filter((s) => s.label.trim())
      .map((s) => ({ label: calm(s.label, "names"), time: formatTimeFor(s.time, "en") })),
    venue: calm(card.venueName, "names"),
    city: calm(card.city, "names"),
    map: lite ? "" : mapsLinkFor(card),
    guest: party.displayName.trim(),
    seats: party.seats > 1 ? `${party.seats} seats` : "",
    seatLabel: party.seatLabel?.trim() ?? "",
  };
}

/** Steps a box's words down until they fit the box it was given (`data-fit`, with a set width and height). */
function squeeze(root: HTMLElement) {
  for (const el of root.querySelectorAll<HTMLElement>("[data-fit]")) {
    el.style.fontSize = "";
    const full = Number.parseFloat(getComputedStyle(el).fontSize);
    for (
      let size = full;
      size > full * 0.62 &&
      (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
      size -= 0.5
    )
      el.style.fontSize = `${size - 0.5}px`;
  }
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type ArtProps = {
  design: Design;
  words: Words;
  buttons: Buttons;
  /** `cover` holds the closed card, `still` the finished one; `play` opens at `openedAt`. */
  mode: "play" | "still" | "cover";
  /** `performance.now()` of the tap that opened the card. */
  openedAt: number | null;
  /** Thumbnails fill their box with the phone card and draw fewer canvas pixels. */
  thumb?: boolean;
};

/** The card's stage, scaled into its box. Builds the drawing, then runs it frame by frame. */
function Art({ design, words, buttons, mode, openedAt, thumb = false }: ArtProps) {
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const frame = useRef<Frame | null>(null);
  const [built, setBuilt] = useState(0);
  /** When the card was first ready to draw. An opening asked for before then starts from here, not part way through. */
  const readyAt = useRef(0);

  useLayoutEffect(() => {
    const el = host.current!;
    const measure = () =>
      setBox((b) =>
        b && b.w === el.clientWidth && b.h === el.clientHeight
          ? b
          : { w: el.clientWidth, h: el.clientHeight },
      );
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The computer layout is for landscape boxes; anything squarer or taller takes the phone layout, however large.
  const wide = !thumb && box !== null && box.w / box.h >= (design.wideFrom ?? 1.1);
  const design0 = wide ? DESIGN.wide : DESIGN.phone;
  // The stage takes the box's shape and only grows past the design's size, so it fills the box with nothing cut off.
  const aspect = box && box.h > 0 ? box.w / box.h : design0.w / design0.h;
  const VW = Math.max(design0.w, Math.round(design0.h * aspect));
  const VH = Math.max(design0.h, Math.round(design0.w / aspect));
  // A thumbnail draws its canvases at the pixels it is shown at (up to twice), so it is sharp on a high-density screen
  // without paying for full-size canvases in a grid of cards.
  const thumbDs =
    thumb && box
      ? Math.min(2, Math.max(0.5, Math.ceil((box.w / VW) * window.devicePixelRatio * 4) / 4))
      : 1;
  // Canvases are drawn at the pixels the screen shows, never more than the card was designed for: finer is unseen work.
  const screenDs = box
    ? Math.min(
        wide ? 2 : 3,
        Math.max(1.5, Math.ceil((box.w / VW) * window.devicePixelRatio * 4) / 4),
      )
    : 2;
  const layout = useMemo<Layout>(
    () => ({ wide, VW, VH, DS: thumb ? thumbDs : screenDs }),
    [wide, VW, VH, thumb, thumbDs, screenDs],
  );
  const measured = box !== null;
  const wordsKey = JSON.stringify(words);
  /** Bumped when a face finishes loading: names measured in a stand-in face are measured again. */
  const [faces, setFaces] = useState(0);

  useEffect(() => {
    // A face can arrive after the build measured with a stand-in: General Sans from Fontshare, or a Sinhala or Tamil
    // face the browser only fetched once those letters were drawn.
    // Only a face the card is written in: a page has others, and building again in the middle of the opening shows.
    const reload = ({ fontfaces }: FontFaceSetLoadEvent) => {
      const used = new Set([...root.current!.querySelectorAll("*")].map((el) => getComputedStyle(el).fontFamily));
      if (fontfaces.some(({ family }) => [...used].some((stack) => stack.includes(family.replaceAll('"', "")))))
        setFaces((n) => n + 1);
    };
    document.fonts.addEventListener("loadingdone", reload);
    return () => document.fonts.removeEventListener("loadingdone", reload);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!measured || !el) return;
    let alive = true;
    void (async () => {
      const next = await design.build({
        root: el,
        el: (name) => el.querySelector(`[data-el="${name}"]`)!,
        layout,
        words,
      });
      await document.fonts.ready;
      if (!alive) return;
      squeeze(el);
      frame.current = next;
      readyAt.current ||= performance.now();
      setBuilt((n) => n + 1);
    })();
    return () => {
      alive = false;
    };
    // biome-ignore lint/correctness/useExhaustiveDependencies: `wordsKey` stands for `words`, which is a new object on every render
  }, [measured, layout, wordsKey, design, faces]);

  useEffect(() => {
    const draw = frame.current;
    if (!draw) return;
    if (mode === "still") return draw(1e4, true);
    if (mode === "cover" || openedAt === null) return draw(0, false);
    // People who turn on "reduce motion" get the finished card straight after the tap.
    if (reducedMotion()) return draw(1e4, true);
    let raf = 0;
    const start = Math.max(openedAt, readyAt.current);
    // A card scrolled out of sight is not drawn; its clock runs on, so it is where it should be on return.
    let seen = true;
    const watch = new IntersectionObserver(([entry]) => (seen = entry!.isIntersecting));
    watch.observe(host.current!);
    const loop = (now: number) => {
      if (seen) draw((now - start) / 1000 + OPEN, false);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [built, mode, openedAt]);

  // The stage has the box's shape, to within a pixel of rounding; the larger of the two scales covers that pixel, so no
  // hairline shows along a side.
  const z = box ? Math.max(box.w / layout.VW, box.h / layout.VH) : 0;
  return (
    <div ref={host} className="sx-box ph-no-capture">
      {design.stylesheets?.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      <div
        ref={root}
        className={`sx-card sx-${design.id} ${layout.wide ? "is-wide" : "is-phone"}${layout.wide && layout.VH >= TALL ? " is-tall" : ""}`}
        style={{
          width: layout.VW,
          height: layout.VH,
          transform: box
            ? `translate(${(box.w - layout.VW * z) / 2}px, ${(box.h - layout.VH * z) / 2}px) scale(${z})`
            : undefined,
          visibility: built ? undefined : "hidden",
        }}
      >
        {design.render({ layout, words, buttons })}
      </div>
    </div>
  );
}

/** "Designed by Sethun", linked to his Instagram. He asked for it on every one of his cards. */
export function SethunCredit() {
  return (
    <a
      href={SETHUN.url}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2"
    >
      DESIGNED BY SETHUN ({SETHUN.handle})
    </a>
  );
}

/**
 * The guest page of one of Sethun's cards. It opens on the closed cover, which is a real button; the card's own
 * "Will you attend?" and "i" buttons drive the reply and details sheets once they have come in.
 */
export function SethunGuestPage({ design, ...props }: GuestPageProps & { design: Design }) {
  const { card, party, lite = false, print = false } = props;
  const { c } = useCopy();
  const words = useMemo(() => wordsFor(card, party, lite), [card, party, lite]);
  const mode = lite || print ? "still" : "play";
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  // The catalogue's live preview opens the card itself, as if tapped, so the opening plays where people browse designs.
  useEffect(() => {
    if (props.autoplay && !lite && !print) setOpenedAt(performance.now());
  }, [props.autoplay, lite, print]);
  const [live, setLive] = useState(false);
  const article = useRef<HTMLElement>(null);

  useEffect(() => {
    if (openedAt === null) return;
    const wait = reducedMotion()
      ? 0
      : (design.liveAt - OPEN) * 1000 - (performance.now() - openedAt);
    const timer = setTimeout(() => setLive(true), Math.max(0, wait));
    return () => clearTimeout(timer);
  }, [openedAt, design.liveAt]);

  const [first, second] = words.names;
  return (
    <GuestStage {...props} toneClass={`tone-${design.id}`} credit={<SethunCredit />}>
      {({ rsvp, info, cta, moreInfo, table }) => {
        const pressable = mode === "play" && live;
        const buttons: Buttons = {
          cta: { type: "button", onClick: rsvp, disabled: !pressable, children: cta },
          info: { type: "button", onClick: info, disabled: !pressable, "aria-label": moreInfo },
          table: table ? { type: "button", onClick: table.open, disabled: !pressable, "aria-label": table.says, title: table.says, children: <TableMark label={table.label} className="m-auto size-9" /> } : null,
        };
        return (
          <article
            ref={article}
            tabIndex={-1}
            className="sx"
            data-print={print || undefined}
            aria-label={party.displayName ? c.invitationFor(party.displayName) : c.invitation}
          >
            <h1 className="sr-only">
              {first} &amp; {second}
            </h1>
            <Art design={design} words={words} buttons={buttons} mode={mode} openedAt={openedAt} />
            {mode === "play" && openedAt === null ? (
              <button
                type="button"
                className="sx-open"
                aria-label={`${c.tapToOpen}: ${first} & ${second}`}
                onClick={() => {
                  setOpenedAt(performance.now());
                  article.current?.focus({ preventScroll: true });
                }}
              />
            ) : null}
          </article>
        );
      }}
    </GuestStage>
  );
}

const NOBODY: GuestPartyView = {
  displayName: "",
  ageGroup: null,
  seats: 0,
  seatLabel: null,
  rules: null,
};
const NO_BUTTONS: Buttons = {
  cta: { type: "button", disabled: true, tabIndex: -1 },
  info: { type: "button", disabled: true, tabIndex: -1 },
  table: null,
};

/**
 * The card at poster size, finished unless `closed`, standing still, without its buttons: the same picture a guest gets once the
 * card is open, as the other designs' posters show their card.
 */
export function SethunThumb({ card, design, closed = false }: { card: Card; design: Design; closed?: boolean }) {
  const words = useMemo(() => wordsFor(card, NOBODY, true), [card]);
  return (
    <div className="sx sx-thumb" aria-hidden>
      <Art design={design} words={words} buttons={NO_BUTTONS} mode={closed ? "cover" : "still"} openedAt={null} thumb />
    </div>
  );
}
