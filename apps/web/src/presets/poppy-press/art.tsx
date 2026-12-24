/*
 * Layers, back to front:
 *   .pp                       the table and its light (.pp-sun drifts slowly over it)
 *   .pp-card                  the sheet: it lands and is pressed
 *     .pp-cast                its shadow on the table
 *     .pp-tip                 tips under a finger (tip.ts)
 *       .pp-stock             the thickness of the board
 *       .pp-cut               everything the wavy die cuts off
 *         .pp-text            the words; on an upright sheet the second poppy hangs on the second name
 *         .pp-flower.is-a|b|c one poppy: .pp-stem and .pp-bloom, whose .pp-slice parts fan open
 *         .pp-bevel, .pp-glow, .pp-dusk   the rounded edge and the light while the sheet tips
 *         .pp-platen          the shadow of the press as it comes down
 */
import "@fontsource/libre-caslon-display/latin-400.css";
import "@fontsource/libre-caslon-display/latin-ext-400.css";
import "@fontsource/work-sans/latin-500.css";
import "@fontsource/work-sans/latin-ext-500.css";
import "@fontsource/work-sans/latin-600.css";
import "@fontsource/work-sans/latin-ext-600.css";
import { joinPlace } from "@invite-me/api/invites/card";
import {
  type CSSProperties,
  Fragment,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { useFit } from "../fit";
import { datePartsFor, formatTimeFor, hostsFor, langOf, nameUnits, useCopy } from "../copy";
import { calm, useJustSaidYes } from "../guest-kit";
import { Invited } from "../invited";
import { GuestStage } from "../stage";
import type { GuestPageProps } from "../types";
import { resolveLook } from "./config";
import { BloomArt, BLOOMS, reopen, Stem } from "./flowers";
import "./poppy.css";
import { useTip } from "./tip";
import { wavePath } from "./wave";

const NAME_FONT = '400 100px "Libre Caslon Display", "Noto Serif Sinhala"';
/** Matches `letter-spacing` of `.pp-name`, in em. */
const NAME_TRACKING = 0.01;
/** Names that together are shorter than this, in em, share one line on a phone held sideways. */
const ONE_LINE = 12;

const STEMS = {
  a: "M100 0C84 34 58 66 0 100",
  b: "M100 0C60 22 18 52 0 100",
  c: "M100 0C74 40 40 72 0 100",
};

/**
 * Widths in em, measured in the real face: the widest word of either name, so CSS can set both names
 * as large as the sheet allows, and each whole name, so a poppy can tuck in behind the last letter.
 */
function useNameWidths(name1: string, name2: string) {
  const [em, setEm] = useState(() => {
    const words = `${name1} ${name2}`.split(/\s+/);
    return {
      widest: Math.max(...words.map(nameUnits)) * 0.7,
      first: nameUnits(name1) * 0.7,
      second: nameUnits(name2) * 0.7,
    };
  });
  useLayoutEffect(() => {
    let live = true;
    const measure = () => {
      const pen = document.createElement("canvas").getContext("2d");
      if (!pen || !live) return;
      pen.font = NAME_FONT;
      const width = (text: string) =>
        pen.measureText(text.toUpperCase()).width / 100 + (langOf(text) ? 0 : text.length * NAME_TRACKING);
      setEm({
        widest: Math.max(...`${name1} ${name2}`.split(/\s+/).map(width)),
        first: width(name1),
        second: width(name2),
      });
    };
    measure();
    void document.fonts.load(NAME_FONT, `${name1}${name2}`).then(measure);
    return () => {
      live = false;
    };
  }, [name1, name2]);
  return em;
}

/** The wavy outline for the card's current size. Print has a plain sheet: the paper is the page. */
function useOutline(card: RefObject<HTMLElement | null>, plain: boolean) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = card.current;
    if (!el || plain) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setBox((old) => (old && old.w === w && old.h === h ? old : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [card, plain]);
  return plain || !box ? null : { ...box, d: wavePath(box.w, box.h) };
}

/** Where the petals are, as shares of a tilted bloom's box: its corners are empty paper. */
const SOLID: [string, [number, number, number, number][]][] = [
  [
    ".is-a .pp-bloom",
    [
      [0.1, 0.08, 0.86, 0.7],
      [0.1, 0.7, 0.5, 0.8],
    ],
  ],
  [
    ".is-c .pp-bloom",
    [
      [0.09, 0.35, 0.9, 0.76],
      [0.26, 0.05, 0.75, 0.95],
    ],
  ],
];
/** The middle poppy, on a wide sheet. On an upright one it may touch a name. */
const SOLID_WIDE: typeof SOLID = [
  ...SOLID,
  [
    ".is-b .pp-bloom",
    [
      [0.08, 0.1, 0.92, 0.75],
      [0.3, 0.75, 0.75, 0.95],
    ],
  ],
];

/** Words stay inside the wavy edge and off the poppies. */
function limits(el: HTMLElement) {
  const r = (el.querySelector(".pp-cut") ?? el).getBoundingClientRect();
  // The die-cut wave can dip ~0.05 of the short side into the sheet; keep words clear of its valleys.
  const pad = Math.max(14, Math.min(r.width, r.height) * 0.06);
  const avoid = (r.width > r.height ? SOLID_WIDE : SOLID).flatMap(([bloom, parts]) => {
    const b = el.querySelector(bloom)!.getBoundingClientRect();
    return parts.map(
      ([x, y, right, bottom]) =>
        new DOMRect(
          b.x + b.width * x,
          b.y + b.height * y,
          b.width * (right - x),
          b.height * (bottom - y),
        ),
    );
  });
  return {
    left: r.left + pad,
    right: r.right - pad,
    top: r.top + pad,
    bottom: r.bottom - pad,
    avoid,
  };
}

/** Type pushed into the paper: a shaded wall on the light's side, a lit lip on the other. */
function PressFilter({ id, depth }: { id: string; depth: number }) {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <filter id={id} x="-4%" y="-10%" width="108%" height="120%" colorInterpolationFilters="sRGB">
        <feOffset in="SourceAlpha" dx={depth} dy={depth * 1.15} result="down" />
        <feGaussianBlur in="down" stdDeviation={depth * 0.45} result="soft" />
        <feComposite in="SourceAlpha" in2="soft" operator="out" result="wall" />
        <feFlood floodColor="#2a0c00" floodOpacity="0.62" />
        <feComposite in2="wall" operator="in" result="shade" />
        <feOffset in="SourceAlpha" dx={-depth * 0.8} dy={-depth * 0.9} result="up" />
        <feGaussianBlur in="up" stdDeviation={depth * 0.4} result="upSoft" />
        <feComposite in="SourceAlpha" in2="upSoft" operator="out" result="foot" />
        <feFlood floodColor="#fff" floodOpacity="0.3" />
        <feComposite in2="foot" operator="in" result="gleam" />
        <feOffset in="SourceAlpha" dx={depth * 0.75} dy={depth} result="lipShape" />
        <feFlood floodColor="#fff" floodOpacity="0.85" />
        <feComposite in2="lipShape" operator="in" result="lip" />
        <feOffset in="SourceAlpha" dx={-depth * 0.5} dy={-depth * 0.6} result="rimShape" />
        <feGaussianBlur in="rimShape" stdDeviation={depth * 0.6} result="rimSoft" />
        <feFlood floodColor="#6b4a30" floodOpacity="0.34" />
        <feComposite in2="rimSoft" operator="in" result="rim" />
        <feMerge>
          <feMergeNode in="rim" />
          <feMergeNode in="lip" />
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="shade" />
          <feMergeNode in="gleam" />
        </feMerge>
      </filter>
    </svg>
  );
}

/**
 * One thick die-cut sheet of cotton board on a lit table, letterpressed in a single ink: huge roman
 * capitals between three poppies; an upright sheet's wavy edge cuts them off, a wide one holds them whole. The sheet lands, the press comes down and
 * lifts, and the poppies fan open. Tap one and it opens again; press the sheet and it tips in the light.
 */
export function PoppyGuestPage(props: GuestPageProps) {
  const { card, party, lite = false, print = false } = props;
  const look = resolveLook(card.look);
  const { locale, c } = useCopy();
  const host = hostsFor(card, locale);
  const date = datePartsFor(card.date, locale);
  const [yyyy, mm, dd] = card.date.split("-");
  const from = formatTimeFor(card.timeFrom, locale);
  const to = formatTimeFor(card.timeTo, locale);
  const [between, end] = c.range(from, to);
  const place = joinPlace(card.venueName, card.city);
  const rules = [card.rules, party.rules].filter(Boolean);
  const request = calm(host.lines, "sentence");
  const root = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const ids = useId();
  const em = useNameWidths(card.name1, card.name2);
  const outline = useOutline(sheet, print);
  const saidYes = useJustSaidYes(props.answer);
  const live = !lite && !print;
  useFit(root, ".pp-text", limits, [
    card,
    party.displayName,
    party.ageGroup,
    party.rules,
    lite,
    em,
    locale,
  ]);
  useTip(sheet, live);
  useEffect(() => {
    if (!saidYes || !live || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.current
      ?.querySelectorAll(".pp-flower")
      .forEach((flower, i) => reopen(flower, 250 + i * 140));
  }, [saidYes, live]);

  const flower = (key: keyof typeof BLOOMS) => (
    <div
      className={`pp-flower is-${key}`}
      aria-hidden
      onClick={
        live
          ? (e) =>
              !matchMedia("(prefers-reduced-motion: reduce)").matches && reopen(e.currentTarget)
          : undefined
      }
    >
      <Stem d={STEMS[key]} />
      <BloomArt bloom={BLOOMS[key]} moving={live} />
    </div>
  );

  return (
    <GuestStage {...props} toneClass={`tone-poppy-${look.palette}`}>
      <article
        ref={root}
        className="pp"
        data-age={party.ageGroup ?? "adult"}
        data-print={print || undefined}
        data-lite={lite || undefined}
        data-ready={outline || print ? "" : undefined}
        aria-label={party.displayName ? c.invitationFor(party.displayName) : c.invitation}
      >
        {live ? <div className="pp-sun" aria-hidden /> : null}
        {print ? null : (
          <PressFilter
            id={`${ids}press`}
            depth={outline && Math.min(outline.w, outline.h) > 560 ? 2 : 1.3}
          />
        )}
        <div ref={sheet} className="pp-card">
          {outline ? (
            <svg
              className="pp-cast"
              viewBox={`0 0 ${outline.w} ${outline.h}`}
              width={outline.w}
              height={outline.h}
              aria-hidden
            >
              <path className="pp-cast-far" d={outline.d} />
              <path className="pp-cast-mid" d={outline.d} />
              <path className="pp-cast-near" d={outline.d} />
            </svg>
          ) : null}
          <div className="pp-tip">
            {outline ? (
              <svg
                className="pp-stock"
                viewBox={`0 0 ${outline.w} ${outline.h}`}
                width={outline.w}
                height={outline.h}
                aria-hidden
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <path key={n} d={outline.d} transform={`translate(${n * 0.55} ${n})`} />
                ))}
              </svg>
            ) : null}

            <div
              className="pp-cut"
              style={outline ? { clipPath: `path("${outline.d}")` } : undefined}
            >
              <div className="pp-face" aria-hidden />

              {/* Outside the fitted block: useFit measures every word in it, clipped or not. */}
              <p className="sr-only">
                {date.weekday}, {date.day} {date.month} {date.year}
              </p>

              <div
                className="pp-text"
                style={
                  {
                    "--name-em": em.widest.toFixed(3),
                    "--first-em": em.first.toFixed(3),
                    "--second-em": em.second.toFixed(3),
                  } as CSSProperties
                }
              >
                <header className="pp-head">
                  {party.displayName || host.hosts.length ? (
                    <div className="pp-from">
                      {party.displayName ? (
                        <p className="pp-hello">{c.greet(party.displayName, party.ageGroup)}</p>
                      ) : null}
                      {host.hosts.length ? (
                        <p className="pp-hosts">
                          {host.hosts.map((name, i) => (
                            <Fragment key={i}>
                              <span>
                                {i && host.connector ? (
                                  <span className="pp-soft">
                                    {calm(host.connector, "sentence")}{" "}
                                  </span>
                                ) : null}
                                <span lang={langOf(name)}>{calm(name, "names")}</span>
                              </span>{" "}
                            </Fragment>
                          ))}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  <p className="pp-soft pp-request">
                    {host.hosts.length
                      ? request
                      : request.charAt(0).toUpperCase() + request.slice(1)}
                  </p>
                </header>

                <div
                  className="pp-couple"
                  data-short={em.first + em.second < ONE_LINE || undefined}
                >
                  <h1
                    className="pp-names"
                    style={print ? undefined : { filter: `url(#${ids}press)` }}
                  >
                    <span className="pp-name" lang={langOf(card.name1)}>{card.name1}</span>
                    <span className="pp-join">{c.nameJoin}</span>
                    <span className="pp-name" lang={langOf(card.name2)}>{card.name2}</span>
                  </h1>
                  {flower("b")}
                </div>

                <p className="pp-date" style={print ? undefined : { filter: `url(#${ids}press)` }}>
                  <time dateTime={card.date}>
                    {dd}.{mm}.{yyyy!.slice(2)}
                  </time>
                </p>

                <div className="pp-when">
                  <p className="pp-caps">
                    <span className="pp-unit">{date.weekday}</span>{" "}
                    {from ? (
                      <span className="pp-unit">
                        {to ? `${locale === "en" ? "at " : ""}${from}${between}${to}${end}` : locale === "en" ? `at ${from}` : `${from}ට`}
                      </span>
                    ) : null}
                  </p>
                  {place ? <p className="pp-caps pp-place">{place}</p> : null}
                  {card.subEvents.length ? (
                    <ul className="pp-soft pp-events" data-fit-optional>
                      {card.subEvents.map((event, i) => (
                        <li key={i}>
                          {c.eventAt(calm(event.label, "names"), formatTimeFor(event.time, locale))}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {rules.length ? (
                    <p className="pp-soft pp-rules" data-fit-optional>
                      {rules.map((rule, i) => (
                        <span key={i}>{rule}</span>
                      ))}
                    </p>
                  ) : null}
                  <Invited party={party} print={print} />
                </div>
              </div>

              {flower("a")}
              {flower("c")}

              {outline ? (
                <svg
                  className="pp-bevel"
                  viewBox={`0 0 ${outline.w} ${outline.h}`}
                  width={outline.w}
                  height={outline.h}
                  aria-hidden
                >
                  <linearGradient id={`${ids}edge`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0.1" stopColor="#fff" stopOpacity="0.95" />
                    <stop offset="0.5" stopColor="#fff" stopOpacity="0.25" />
                    <stop offset="0.62" stopColor="#5a3a22" stopOpacity="0.2" />
                    <stop offset="0.95" stopColor="#4a2c18" stopOpacity="0.5" />
                  </linearGradient>
                  <path className="pp-bevel-soft" d={outline.d} stroke={`url(#${ids}edge)`} />
                  <path className="pp-bevel-line" d={outline.d} stroke={`url(#${ids}edge)`} />
                </svg>
              ) : null}
              {live ? (
                <>
                  <div className="pp-glow" aria-hidden />
                  <div className="pp-dusk" aria-hidden />
                  <div className="pp-platen" aria-hidden />
                </>
              ) : null}
            </div>
          </div>
        </div>
      </article>
    </GuestStage>
  );
}
