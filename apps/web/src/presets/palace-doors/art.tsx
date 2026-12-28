import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/dm-serif-display/latin-400-italic.css";
import "@fontsource/lora/latin-400.css";
import "@fontsource/lora/latin-600.css";
import { openingOf } from "@invite-me/api/invites/card";
import { type CSSProperties, useRef, useState } from "react";

import { mapsLinkFor } from "../calendar";
import { useFit } from "../fit";
import { datePartsFor, formatTimeFor, hostsFor, langOf, nameUnits, useCopy } from "../copy";
import { calm, daysLeft, useJustSaidYes } from "../guest-kit";
import { Invited } from "../invited";
import { GuestStage } from "../stage";
import { TimeRange } from "../time-range";
import type { GuestPageProps } from "../types";
import { resolveLook } from "./config";
import { type ArchShape, DoorLeaf, Doorway } from "./doorway";
import { HallLights, HallPicture } from "./hall";
import "./art.css";

const CARD_EVENTS = 2;
const PETALS = Array.from({ length: 22 }, (_, i) => ({ "--i": i, "--x": 6 + ((i * 37) % 88) }) as CSSProperties);

/** The box the words must stay inside: under their arch and between its jambs, above the buttons. */
function limits(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  // Previews and print hide the floating bar; a hidden element measures as an empty box at the page top.
  const bar = el.closest(".stage")?.querySelector(".stage-bar")?.getBoundingClientRect();
  const bottom = (bar && bar.height > 0 ? Math.min(bar.top, r.bottom) : r.bottom) - 8;
  const hall = el.querySelector(".pd-door")!.getBoundingClientRect();
  const niche = el.querySelector(".pd-niche .pd-door")!.getBoundingClientRect();
  // art.css sets the card as a grid in its wide layouts. Only the tall one has a doorway for the words; the short one has a panel.
  if (niche.width === 0 && getComputedStyle(el).display === "grid") return { top: r.top + 10, bottom, left: r.left + r.width * 0.46 + 10, right: r.right - 10 };
  const door = niche.width > 0 ? niche : hall;
  return { top: r.top + door.width * 0.22, bottom, left: door.left + door.width * 0.09, right: door.right - door.width * 0.09 };
}

/** The date; a tap turns it over to the days left. */
function DateFlip({ iso }: { iso: string }) {
  const { locale, c } = useCopy();
  const date = datePartsFor(iso, locale);
  // Worked out on the first tap, so the server and the browser draw the same page.
  const [left, setLeft] = useState(0);
  const [turned, setTurned] = useState(false);
  const [lead, count, tail] = c.daysLine(left);
  return (
    <button
      type="button"
      className="pd-date"
      aria-pressed={turned}
      title={c.tapForDays}
      onClick={() => {
        setLeft(daysLeft(iso));
        setTurned((t) => !t);
      }}
    >
      <span className="pd-face pd-face-front" aria-hidden={turned}>
        <span>{calm(date.weekday, "names")}</span> <b>{date.day}</b>{" "}
        <span>{calm(date.month, "names")}</span>
      </span>
      <span className="pd-face pd-face-back" aria-hidden={!turned}>
        <span>{lead}</span> <b>{count}</b>{" "}
        <span>{tail}</span>
      </span>
    </button>
  );
}

/**
 * The invitation is a palace doorway. Two carved leaves carry the guest's name and open on a hall in the
 * evening, where the lamps are lit one by one. The couple's names are on the wall over the inner arch and the
 * details lie on the carpet that runs out to the guest. When the guest says yes the lamps flare and petals fall.
 */
export function PalaceGuestPage(props: GuestPageProps) {
  const { card, party, lite = false, print = false } = props;
  const look = resolveLook(card.look);
  const { locale, c } = useCopy();
  const host = hostsFor(card, locale);
  const venue = calm(card.venueName, "names");
  const city = calm(card.city, "names");
  const map = lite ? "" : mapsLinkFor(card);
  const names = [calm(card.name1, "names"), calm(card.name2, "names")] as const;
  const request = calm(host.lines, "sentence");
  const longest = Math.max(...names.flatMap((name, i) => name.split(" ").map((word, k) => nameUnits(word) + (i === 1 && k === 0 ? 2 : 0))));
  const [open, setOpen] = useState(false);
  // The cover has these doors too; behind it a second pair would open.
  const doors = look.opening !== "none" && openingOf(card) === "none";
  const saidYes = useJustSaidYes(props.answer);
  const root = useRef<HTMLElement>(null);
  useFit(root, ".pd-hosts, .pd-when", limits, [card, party.displayName, party.ageGroup, lite, locale]);

  return (
    <GuestStage {...props} toneClass={`tone-golden-${look.backdrop} tone-palace`}>
      <article
        ref={root}
        className={`pd pw-${look.backdrop} ${open || !doors ? "is-open" : ""} ${saidYes ? "is-yes" : ""}`}
        data-age={party.ageGroup ?? "adult"}
        aria-label={party.displayName ? c.invitationFor(party.displayName) : c.invitation}
      >
        <header className="pd-hosts">
          {host.hosts[0] ? <p className="pd-host" lang={langOf(host.hosts[0])}>{calm(host.hosts[0], "names")}</p> : null}
          {host.connector ? <p className="pd-soft">{calm(host.connector, "sentence")}</p> : null}
          {host.hosts[1] ? <p className="pd-host" lang={langOf(host.hosts[1])}>{calm(host.hosts[1], "names")}</p> : null}
          <p className="pd-request">{host.hosts.length ? request : request.charAt(0).toUpperCase() + request.slice(1)}</p>
        </header>

        <h1 className="pd-names" style={{ "--len": Math.max(longest, 6) } as CSSProperties}>
          <span lang={langOf(names[0])}>{names[0]}</span>
          <span lang={langOf(names[1])}>
            <i>&amp;</i> {names[1]}
          </span>
        </h1>

        <div className="pd-view">
          <HallPicture backdrop={look.backdrop!} />
          {/* The lamps start again from dark when the doors are opened, these or the cover's. */}
          <HallLights key={String(open || props.autoplay)} />
        </div>

        <section className="pd-when">
          <DateFlip key={card.date} iso={card.date} />
          <p className="pd-time">
            <TimeRange card={card} lead={datePartsFor(card.date, "en").year} />
          </p>
          {card.subEvents.slice(0, CARD_EVENTS).map((s, i) => (
            <p key={i} className="pd-soft" data-fit-optional>
              {c.eventAt(calm(s.label, "names"), formatTimeFor(s.time, locale))}
            </p>
          ))}
          {card.subEvents.length > CARD_EVENTS ? (
            <p className="pd-soft" data-fit-optional>
              {c.moreInSchedule(card.subEvents.length - CARD_EVENTS)}
            </p>
          ) : null}
          {venue ? (
            <p className="pd-venue">
              {map ? (
                <a href={map} target="_blank" rel="noopener noreferrer" title={c.openMaps}>
                  {venue}
                </a>
              ) : (
                <span>{venue}</span>
              )}
            </p>
          ) : null}
          {city ? <p className="pd-soft">{city}</p> : null}
          <Invited party={party} print={print} />
        </section>

        {saidYes && !lite ? (
          <div className="pd-petals" aria-hidden>
            {PETALS.map((style, i) => (
              <i key={i} style={style} />
            ))}
          </div>
        ) : null}

        <div className="pd-wall">
          <div className="pd-door">
            {lite || !doors ? null : (
              <div className="pd-leaves">
                <div className="pd-leaf pd-leaf-left">
                  <DoorLeaf />
                </div>
                <div className="pd-leaf pd-leaf-right">
                  <DoorLeaf />
                </div>
                <button
                  type="button"
                  className="pd-knock"
                  onClick={() => {
                    setOpen(true);
                    navigator.vibrate?.(12);
                  }}
                >
                  {party.displayName ? <b lang={langOf(party.displayName)}>{party.displayName}</b> : <b>{c.welcome}</b>}
                  <span>{c.tapToOpen}</span>
                </button>
              </div>
            )}
            <Doorway shape={look.arch as ArchShape} lit={!print && props.answer === "yes"} />
          </div>
        </div>
        {/* The words' own doorway on wide screens, cut in the same wall. */}
        <div className="pd-wall pd-niche">
          <div className="pd-door">
            <Doorway shape={look.arch as ArchShape} lit={!print && props.answer === "yes"} />
          </div>
        </div>
      </article>
    </GuestStage>
  );
}
