import { type CSSProperties, type ReactNode, useRef } from "react";

import { mapsLinkFor } from "./calendar";
import { datePartsFor, formatTimeFor, hostsFor, langOf, nameUnits, useCopy } from "./copy";
import { useFit } from "./fit";
import { calm } from "./guest-kit";
import { Invited } from "./invited";
import { GuestStage } from "./stage";
import { type NameFace, type ThumbArtProps, thumbText } from "./thumb-text";
import { TimeRange } from "./time-range";
import type { GuestPageProps } from "./types";
import "./scene.css";

/*
 * The frame of the painted designs (Ran Poruwa, Nelum, Mayura Raathri): words above, a scene of moving
 * cut-outs below. The scene is measured on the 390 x 844 screen it was drawn on, so a layer's place here
 * is its place in the design file.
 */
const CARD_EVENTS = 2;

/** A layer's place on the 390 x 844 screen: left, top, width, height. Anything extra is passed on as style. */
export function at(
  x: number,
  y: number,
  w: number,
  h: number,
  extra: Record<string, string | number> = {},
): CSSProperties {
  return { "--x": x, "--y": y, "--w": w, "--h": h, ...extra } as CSSProperties;
}

/** When a line of words comes in, in seconds. */
const enter = (seconds: number) => ({ "--in": `${seconds}s` }) as CSSProperties;

/** The box the words must stay inside: above the part of the scene that has to be seen. */
function limits(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const side = r.width * 0.03;
  // Previews and print hide the floating bar; a hidden element measures as an empty box at the page top.
  const bar = el.closest(".stage")?.querySelector(".stage-bar")?.getBoundingClientRect();
  const floor = bar && bar.height > 0 ? Math.min(bar.top, r.bottom) : r.bottom;
  // Same switch as the @container stage (min-aspect-ratio: 5/4) layout in scene.css.
  if (r.width / r.height >= 5 / 4)
    return {
      top: r.top + 8,
      bottom: floor - 8,
      left: r.left + r.width * 0.46,
      right: r.right - side,
    };
  const scene = Number.parseFloat(getComputedStyle(el.querySelector(".sc-art")!).minHeight) || 0;
  // While the last line is still rising into place, measure it where it will rest.
  const last = el.querySelector(".sc-when")?.lastElementChild;
  const rising = last
    ? Number.parseFloat(getComputedStyle(last).translate.split(" ")[1] ?? "0") || 0
    : 0;
  return {
    top: r.top + 8,
    bottom: floor - scene + rising + 1,
    left: r.left + side,
    right: r.right - side,
  };
}

const Drawn = ({ name, children }: { name: string; children: ReactNode }) => (
  <>
    <span className="sr-only">{name}</span>
    <span aria-hidden>{children}</span>
  </>
);

export type SceneProps = GuestPageProps & {
  /** Sets the `sc-<design>` and `tone-<design>` classes. */
  design: string;
  /** A Sinhala line over the hosts. */
  greeting: string;
  /** What stands between the names. `and` is said in the guest's language. */
  joiner: "&" | "and";
  /** `numbers` sets the date large as 24 · 04 · 2027 under the weekday. */
  dateStyle?: "line" | "numbers";
  /** Draws a name instead of setting it as text. The name itself stays for screen readers. */
  drawName?: (name: string, which: 1 | 2) => ReactNode;
  /** What fills the whole card behind the words. */
  back: ReactNode;
  /** The layers of the scene, placed with `at`. */
  art: ReactNode;
};

export function SceneCard({
  design,
  greeting,
  joiner,
  dateStyle = "line",
  drawName,
  back,
  art,
  ...props
}: SceneProps) {
  const { card, party, lite = false, print = false } = props;
  const { locale, c } = useCopy();
  const host = hostsFor(card, locale);
  const date = datePartsFor(card.date, locale);
  const venue = calm(card.venueName, "names");
  const city = calm(card.city, "names");
  const map = lite ? "" : mapsLinkFor(card);
  const names = [calm(card.name1, "names"), calm(card.name2, "names")] as const;
  const request = calm(host.lines, "sentence");
  const longest = Math.max(...names.flatMap((name) => name.split(" ").map(nameUnits)));
  /** Letters in "name & name" when both stand on one line. */
  const row = nameUnits(names[0]) + nameUnits(names[1]) + 3;
  const root = useRef<HTMLElement>(null);
  useFit(root, ".sc-hosts, .sc-names, .sc-when", limits, [
    card,
    party.displayName,
    party.ageGroup,
    lite,
    locale,
  ]);

  return (
    <GuestStage {...props} toneClass={`tone-${design}`}>
      <article
        ref={root}
        className={`sc sc-${design}`}
        data-age={party.ageGroup ?? "adult"}
        aria-label={party.displayName ? c.invitationFor(party.displayName) : c.invitation}
      >
        <div className="sc-back" aria-hidden>
          {back}
        </div>

        <header className="sc-hosts">
          <p className="sc-greeting" lang="si" style={enter(0.5)}>
            {greeting}
          </p>
          {host.hosts[0] ? (
            <p className="sc-host" style={enter(0.7)}>
              {calm(host.hosts[0], "names")}
            </p>
          ) : null}
          {host.connector ? (
            <p className="sc-soft" style={enter(0.8)}>
              {calm(host.connector, "sentence")}
            </p>
          ) : null}
          {host.hosts[1] ? (
            <p className="sc-host" style={enter(0.9)}>
              {calm(host.hosts[1], "names")}
            </p>
          ) : null}
          <p className="sc-request" style={enter(1)}>
            {host.hosts.length ? request : request.charAt(0).toUpperCase() + request.slice(1)}
          </p>
        </header>

        <h1
          className="sc-names"
          data-row={row <= 22 || undefined}
          style={{ "--len": Math.max(longest, 6), "--row": row } as CSSProperties}
        >
          <span lang={langOf(names[0])} style={enter(1.3)}>
            {drawName ? <Drawn name={names[0]}>{drawName(names[0], 1)}</Drawn> : names[0]}
          </span>{" "}
          <i style={enter(1.6)}>{joiner === "and" ? c.nameJoin : joiner}</i>{" "}
          <span lang={langOf(names[1])} style={enter(1.9)}>
            {drawName ? <Drawn name={names[1]}>{drawName(names[1], 2)}</Drawn> : names[1]}
          </span>
        </h1>

        <section className="sc-when">
          {dateStyle === "numbers" ? (
            <>
              <p className="sc-day" style={enter(2)}>
                {calm(date.weekday, "names")}
              </p>
              <p className="sc-date" style={enter(2.2)}>
                {card.date.split("-").reverse().join(" · ")}
              </p>
            </>
          ) : (
            <p className="sc-date" style={enter(2.2)}>
              {calm(date.weekday, "names")} · {date.day} {calm(date.month, "names")} {date.year}
            </p>
          )}
          <p className="sc-time" style={enter(2.4)}>
            <TimeRange card={card} />
          </p>
          {card.subEvents.slice(0, CARD_EVENTS).map((s, i) => (
            <p key={i} className="sc-soft" style={enter(2.4)} data-fit-optional>
              {c.eventAt(calm(s.label, "names"), formatTimeFor(s.time, locale))}
            </p>
          ))}
          {card.subEvents.length > CARD_EVENTS ? (
            <p className="sc-soft" style={enter(2.4)} data-fit-optional>
              {c.moreInSchedule(card.subEvents.length - CARD_EVENTS)}
            </p>
          ) : null}
          {venue || city ? (
            <p className="sc-venue" style={enter(2.6)}>
              {venue && map ? (
                <a href={map} target="_blank" rel="noopener noreferrer" title="Open in Google Maps">
                  {venue}
                </a>
              ) : (
                <span>{venue}</span>
              )}
              {city ? <span>{venue ? `, ${city}` : city}</span> : null}
            </p>
          ) : null}
          <div className="sc-invited" style={enter(2.8)}>
            <Invited party={party} print={print} />
          </div>
        </section>

        <div className="sc-art" aria-hidden>
          <div className="sc-scene">{art}</div>
        </div>
      </article>
    </GuestStage>
  );
}

/** The same card at poster size, standing still: the names and the date over the scene. */
export function SceneThumb({
  card,
  size,
  design,
  face,
  dateTop,
  joiner,
  drawName,
  back,
  art,
}: ThumbArtProps & {
  design: string;
  face: NameFace;
  /** Fraction of the card's height. */ dateTop: number;
  joiner: string;
  drawName?: SceneProps["drawName"];
  back: ReactNode;
  art: ReactNode;
}) {
  const { name1, name2, date, nameStyle } = thumbText(card, size, face);
  const [top, bottom] = face.zone;
  return (
    <div className={`tone-${design} sc sc-${design} sc-still`}>
      <div className="sc-back">{back}</div>
      <div className="sc-art">
        <div className="sc-scene">{art}</div>
      </div>
      <p className="sc-poster" style={{ top: `${top * 100}%`, height: `${(bottom - top) * 100}%` }}>
        <span className="sc-poster-names" style={{ ...nameStyle, lineHeight: face.lineHeight }}>
          {drawName ? drawName(name1, 1) : name1} <i>{joiner}</i> {drawName ? drawName(name2, 2) : name2}
        </span>
      </p>
      <p className="sc-poster-date" style={{ top: `${dateTop * 100}%` }}>
        {date}
      </p>
    </div>
  );
}
