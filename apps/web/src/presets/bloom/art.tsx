import { Fragment, type ReactNode } from "react";

import { type Design, SethunGuestPage, type Words } from "../sethun/card";
import type { GuestPageProps } from "../types";
import { buildBloom } from "./build";
import bloomGarden from "./layers/bloom_garden.webp";
import bloomGroup from "./layers/bloom_group.webp";
import bloomHead from "./layers/bloom_head.webp";
import bloomStem from "./layers/bloom_stem.webp";
import bwideGarden from "./layers/bwide_garden.webp";
import bwideGroup from "./layers/bwide_group.webp";
import bwideHead from "./layers/bwide_head.webp";
import bwideStem from "./layers/bwide_stem.webp";
import grain from "./layers/grain.webp";
import "./bloom.css";

/*
 * BLOOM, by Sethun. A poppy opens over the two names, which are written in as the letter they share becomes the
 * "&". The markup here is the demo's, with only the current layout kept; the drawing is in build.ts.
 */

const PHONE = { garden: bloomGarden, group: bloomGroup, stem: bloomStem, head: bloomHead };
const WIDE = { garden: bwideGarden, group: bwideGroup, stem: bwideStem, head: bwideHead };

/** Where each growing text block sits and how big its box is, in card pixels. Long data shrinks inside it. */
const PHONE_AT = {
  parents: { left: 22, top: 26, width: 172, height: 56 },
  request: { left: 206, top: 26, width: 160, height: 62, textWrap: "balance" as const },
  shared: { left: 22 },
  date: { left: 22, top: 360, width: 331, height: 54 },
  venue: { left: 22, top: 431, width: 331, height: 70 },
  family: { left: 22, top: 519, width: 331, height: 38 },
};
const WIDE_AT = {
  parents: { left: 56, top: 36, width: 300, height: 60 },
  request: { left: 372, top: 36, width: 340, height: 50, textWrap: "balance" as const },
  shared: { left: 740, top: 36 },
  date: { left: 56, top: 556, width: 240, height: 74 },
  venue: { left: 300, top: 556, width: 260, height: 74 },
  family: { left: 566, top: 556, width: 300, height: 50 },
};

/** Lines with a break between each, leaving out the blank ones. */
function lines(parts: ReactNode[]) {
  const shown = parts.filter((p) => p !== null && p !== false && p !== "");
  return shown.map((p, i) => (
    <Fragment key={i}>
      {i ? <br /> : null}
      {p}
    </Fragment>
  ));
}

/** The hosts: "Mr. & Mrs. Perera together" over "with Mr. & Mrs. Silva", or the one host alone. */
function Parents({ words }: { words: Words }) {
  const [first, second] = words.hosts;
  return (
    <>
      <b>{first}</b>
      {second ? (
        <>
          {words.connector ? ` ${words.connector.replace(/ with$/, "")}` : ""}
          <br />
          with <b>{second}</b>
        </>
      ) : null}
    </>
  );
}

/** The venue, linked to the map when there is one. Wide sets the city on the venue's line; the phone gives it its own. */
function venueLines(words: Words, wide: boolean) {
  const { venue, city, map, events } = words;
  const name = venue ? <b>{venue}</b> : null;
  const linked =
    name && map ? (
      <a href={map} target="_blank" rel="noopener noreferrer" title="Open in Google Maps">
        {name}
      </a>
    ) : (
      name
    );
  const eventLines = events.flatMap((e) => [e.label, e.time ? `at ${e.time}` : ""]);
  if (wide) {
    const place = venue && city ? `, ${city}` : city;
    return lines([
      <Fragment key="venue">
        {linked}
        {place}
      </Fragment>,
      ...eventLines,
    ]);
  }
  return lines([linked, city, ...eventLines]);
}

function render({ layout, words, buttons }: Parameters<Design["render"]>[0]) {
  const { wide, VW, VH } = layout;
  const pic = wide ? WIDE : PHONE;
  const at = wide ? WIDE_AT : PHONE_AT;
  // The design's own size. Extra width centres the composition (dx each side); extra height sits between the
  // names and the bottom, so everything below the names moves down by dy and the sky grows.
  const DW = wide ? 1440 : 375;
  const DH = wide ? 900 : 812;
  const dx = (VW - DW) / 2;
  const dy = VH - DH;
  const place = (p: { left: number; top?: number }, low = false) => ({
    ...p,
    left: p.left + dx,
    top: p.top === undefined ? undefined : p.top + (low ? dy : 0),
  });
  // The poppy row is mirrored outward in tiles so it covers the extra width without stretching.
  const tiles = Array.from({ length: Math.ceil(dx / DW) }, (_, i) => i + 1).flatMap((k) => [
    { left: dx - k * DW, flip: k % 2 === 1 },
    { left: dx + k * DW, flip: k % 2 === 1 },
  ]);
  const [first, second] = words.names;
  const guest = words.guest ? (
    <>
      <b>{words.guest}</b>
      {words.seats ? `, ${words.seats}` : ""}
    </>
  ) : (
    words.seats
  );
  // The guest's table stands before the reply button, which moves over for it.
  const aside = buttons.table ? 66 : 0;
  return (
    <>
      <img
        className="abs"
        data-el="garden"
        src={pic.garden}
        alt=""
        draggable={false}
        style={{ left: 0, top: 0, width: VW, height: VH, objectFit: "cover" }}
      />
      <canvas className="abs f" data-el="names" />
      <div
        className="abs"
        data-el="sway"
        style={{ left: 0, top: 0, width: VW, height: VH, transformOrigin: "50% 100%" }}
      >
        {tiles.map((t) => (
          <img
            key={t.left}
            className="abs"
            src={pic.group}
            alt=""
            draggable={false}
            style={{
              left: t.left,
              top: dy,
              width: DW,
              height: DH,
              transform: t.flip ? "scaleX(-1)" : undefined,
            }}
          />
        ))}
        <img
          className="abs"
          data-el="group"
          src={pic.group}
          alt=""
          draggable={false}
          style={{ left: dx, top: dy, width: DW, height: DH }}
        />
      </div>
      <div
        className="abs"
        style={{ left: 0, top: 0, right: 0, height: (wide ? 900 : 727) + dy, overflow: "hidden" }}
      >
        {/* the tall poppy bends at its foot and opens at its neck */}
        <div
          className="abs tilt"
          data-el="tilt"
          style={{
            left: 0,
            top: 0,
            width: VW,
            height: VH,
            transformOrigin: wide
              ? `${1200.9 + dx}px ${900 + dy}px`
              : `${292 + dx}px ${727 + dy}px`,
          }}
        >
          <img
            className="abs"
            data-el="stem"
            src={pic.stem}
            alt=""
            draggable={false}
            style={{ left: dx, top: dy, width: DW, height: DH }}
          />
          <img
            className="abs"
            data-el="head"
            src={pic.head}
            alt=""
            draggable={false}
            style={{
              left: dx,
              top: dy,
              width: wide ? DW : 455,
              height: DH,
              transformOrigin: wide ? "1115px 394px" : "305px 421px",
            }}
          />
        </div>
      </div>
      <canvas className="abs f" data-el="dust" />

      {words.hosts.length ? (
        <div className="abs m" data-in="2.6" data-fit style={place(at.parents)}>
          <Parents words={words} />
        </div>
      ) : null}
      <div className="abs m" data-in="2.75" data-fit style={place(at.request)}>
        {[
          words.hosts.length
            ? words.request
            : words.request.charAt(0).toUpperCase() + words.request.slice(1),
          words.occasion,
        ]
          .filter(Boolean)
          .join(" ")}
      </div>
      <div className="abs m" data-in="3.3" data-el="shared" style={place(at.shared)}>
        <span className="sh" data-el="sharedText" />
      </div>
      <div className="abs m" data-in="3.6" data-fit style={place(at.date, true)}>
        {lines([
          <b key="day">{lines([words.weekday, `${words.day} ${words.month} ${words.year}`])}</b>,
          words.time,
        ])}
      </div>
      <div className="abs m" data-in="3.8" data-fit style={place(at.venue, true)}>
        {venueLines(words, wide)}
      </div>
      {guest || words.seatLabel ? (
        <div className="abs m" data-in="4" data-fit style={place(at.family, true)}>
          {lines([guest, words.seatLabel])}
        </div>
      ) : null}

      <button
        {...buttons.cta}
        className="abs btn"
        data-in="4.3"
        data-pop=""
        style={
          wide ? { left: 56 + aside + dx, right: "auto", width: 260 } : { left: 22 + aside + dx, right: 82 + dx }
        }
      />
      {buttons.table ? <button {...buttons.table} className="abs i table" data-in="4.45" data-pop="" style={{ left: (wide ? 56 : 18) + dx, right: "auto" }} /> : null}
      <button
        {...buttons.info}
        className="abs i"
        data-in="4.45"
        data-pop=""
        style={wide ? { left: 328 + aside + dx, right: "auto" } : { right: 18 + dx }}
      >
        i
      </button>
      {/* the closed cover: the two names, crossed like a crossword */}
      <div
        className="abs cover"
        data-el="cover"
        aria-hidden
        style={wide ? { left: 56 + dx, top: 40 } : { left: 22 + dx, top: 26 }}
      >
        {first} &amp; {second}
        <br />
        <span>{words.dateLine}</span>
      </div>
      <div className="sx-grain" style={{ backgroundImage: `url(${grain})` }} />
    </>
  );
}

export const BLOOM: Design = {
  id: "bloom",
  render,
  build: buildBloom,
  // The "i" button comes in at 4.45 s of the story and takes 0.55 s; the card's clock starts at OPEN.
  liveAt: 6.1,
};

export function BloomGuestPage(props: GuestPageProps) {
  return <SethunGuestPage {...props} design={BLOOM} />;
}
