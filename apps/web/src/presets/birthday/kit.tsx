import { type CSSProperties, type RefObject, useLayoutEffect, useRef } from "react";

import { mapsLinkFor } from "../calendar";
import { datePartsFor, formatTimeFor, hostsFor, langOf, type Locale, nameUnits, useCopy } from "../copy";
import { useFit } from "../fit";
import { calm } from "../guest-kit";
import { Invited } from "../invited";
import { thumbNames } from "../thumb-text";
import { TimeRange } from "../time-range";
import type { GuestPageProps } from "../types";
import "../scene.css";
import "./birthday.css";

/*
 * What the birthday designs share. A card is a column of words (`by-words`) beside or above its artwork (`by-art`):
 * the hosts, one name set as large as its box allows, the birthday and the day. Placing layers (`sc-at`) and the
 * words' entrance (`sc-show`, `sc-rise`) come from scene.css.
 */
const CARD_EVENTS = 2;

/** When a line of words comes in, in seconds. */
const enter = (seconds: number) => ({ "--in": `${seconds}s` }) as CSSProperties;

/** "5th birthday", or only "Birthday" when the host keeps the age private. */
export function birthdayWords(age: number | undefined, locale: Locale) {
  if (locale === "si") return { word: "උපන්දිනය", line: age ? `${age} වන උපන්දිනය` : "උපන්දිනය" };
  if (!age) return { word: "Birthday", line: "Birthday" };
  const teen = age % 100 > 10 && age % 100 < 14;
  const suffix = teen ? "th" : (["th", "st", "nd", "rd"][age % 10] ?? "th");
  return { word: "birthday", line: `${age}${suffix} birthday` };
}

/** Under this share of the box's height a name is too small to lead the card. */
const SMALLEST = 0.2;

/** Sets the words of a box as large as the box allows, wrapping between words. Only one endless word is broken inside. */
function useFill(box: RefObject<HTMLElement | null>, text: string) {
  useLayoutEffect(() => {
    const el = box.current;
    const words = el?.firstElementChild as HTMLElement | null | undefined;
    if (!el || !words) return;
    const run = () => {
      const { clientWidth: width, clientHeight: height } = el;
      if (!width || !height) return;
      const largest = (most: number) => {
        let low = 6;
        let high = most;
        while (high - low > 0.5) {
          const size = (low + high) / 2;
          words.style.fontSize = `${size}px`;
          if (words.scrollWidth <= width && words.offsetHeight <= height) low = size;
          else high = size;
        }
        return low;
      };
      words.style.overflowWrap = "";
      let size = largest(height);
      if (size < height * SMALLEST) {
        words.style.overflowWrap = "anywhere";
        size = largest(height * SMALLEST * 1.4);
      }
      words.style.fontSize = `${size}px`;
    };
    run();
    const watch = new ResizeObserver(run);
    watch.observe(el);
    void document.fonts.ready.then(run);
    document.fonts.addEventListener("loadingdone", run);
    return () => {
      watch.disconnect();
      document.fonts.removeEventListener("loadingdone", run);
    };
  }, [box, text]);
}

/** The celebrant's name. Until it has been measured, CSS sizes it from its longest word. */
export function Name({ name, as: Tag = "h1" }: { name: string; as?: "h1" | "p" }) {
  const box = useRef<HTMLHeadingElement>(null);
  useFill(box, name);
  const longest = Math.max(4, ...name.split(" ").map(nameUnits));
  return (
    <Tag ref={box} className="by-name" style={{ "--len": longest, ...enter(0.9) } as CSSProperties}>
      <span lang={langOf(name)}>{name}</span>
    </Tag>
  );
}

/** The words of a card, tidied and in the guest's language. */
export function useBirthday({ card }: Pick<GuestPageProps, "card">) {
  const { locale } = useCopy();
  return { name: calm(card.name1, "names"), ...birthdayWords(card.age, locale) };
}

/** The same words for a poster: always English, and only the first name when the poster is tiny. */
export function posterWords(card: GuestPageProps["card"], short: boolean) {
  const { name1 } = thumbNames(card);
  const date = new Date(`${card.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: short ? undefined : "numeric", timeZone: "UTC" });
  return { name: short ? name1.split(" ")[0]! : name1, date, ...birthdayWords(card.age, "en") };
}

export function Hosts({ card }: Pick<GuestPageProps, "card">) {
  const { locale } = useCopy();
  const host = hostsFor(card, locale);
  const request = calm(host.lines, "sentence");
  return (
    <header className="by-hosts">
      {host.hosts.map((name, i) => (
        <p key={i} className="by-host" lang={langOf(name)} style={enter(0.4)}>
          {i && host.connector ? <span className="by-soft">{calm(host.connector, "sentence")} </span> : null}
          {calm(name, "names")}
        </p>
      ))}
      <p className="by-request" style={enter(0.6)}>
        {host.hosts.length ? request : request.charAt(0).toUpperCase() + request.slice(1)}
      </p>
    </header>
  );
}

export function When({ card, party, lite, print }: GuestPageProps) {
  const { locale, c } = useCopy();
  const date = datePartsFor(card.date, locale);
  const venue = calm(card.venueName, "names");
  const city = calm(card.city, "names");
  const map = lite ? "" : mapsLinkFor(card);
  return (
    <section className="by-when">
      <p className="by-date" style={enter(1.3)}>
        {calm(date.weekday, "names")}, <span className="by-unit">{date.day} {calm(date.month, "names")} {date.year}</span>
      </p>
      <p className="by-time" style={enter(1.4)}>
        <TimeRange card={card} />
      </p>
      {venue || city ? (
        <p className="by-venue" style={enter(1.5)}>
          {venue && map ? (
            <a href={map} target="_blank" rel="noopener noreferrer" title={c.openMaps}>
              {venue}
            </a>
          ) : (
            <span>{venue}</span>
          )}
          {city ? <span>{venue ? `, ${city}` : city}</span> : null}
        </p>
      ) : null}
      {card.subEvents.slice(0, CARD_EVENTS).map((event, i) => (
        <p key={i} className="by-soft" style={enter(1.6)} data-fit-optional>
          {c.eventAt(calm(event.label, "names"), formatTimeFor(event.time, locale))}
        </p>
      ))}
      {card.subEvents.length > CARD_EVENTS ? (
        <p className="by-soft" style={enter(1.6)} data-fit-optional>
          {c.moreInSchedule(card.subEvents.length - CARD_EVENTS)}
        </p>
      ) : null}
      <div className="by-invited" style={enter(1.7)}>
        <Invited party={party} print={print} />
      </div>
    </section>
  );
}

/** The words stay inside their own column, above the floating buttons. */
function limits(el: HTMLElement) {
  const r = el.querySelector(".by-words")!.getBoundingClientRect();
  const bar = el.closest(".stage")?.querySelector(".stage-bar")?.getBoundingClientRect();
  // Tall letters reach a little over their own line.
  return { top: r.top - r.height * 0.03, bottom: bar && bar.height > 0 ? Math.min(bar.top, r.bottom) : r.bottom, left: r.left, right: r.right };
}

/** Shrinks the lines around the name until the whole column fits; see fit.ts. */
export function useWords(root: RefObject<HTMLElement | null>, { card, party, lite }: GuestPageProps) {
  const { locale } = useCopy();
  useFit(root, ".by-hosts, .by-line, .by-when", limits, [card, party.displayName, party.ageGroup, lite, locale]);
}

/** Whether a tap may play something: never when the guest asked for less motion. */
export const mayPlay = (live: boolean | undefined) => Boolean(live) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
