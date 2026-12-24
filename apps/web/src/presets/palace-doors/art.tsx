import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import "@fontsource/hanken-grotesk/latin-400.css";
import "@fontsource/hanken-grotesk/latin-600.css";
import { cardDateParts, formatTime, hostBlock } from "@invite-me/api/invites/card";
import { type CSSProperties, useRef, useState } from "react";

import { mapsLinkFor } from "../calendar";
import { useFit } from "../fit";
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

/** The box the words must stay inside: under the arch and between its jambs, above the buttons. */
function limits(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  // Previews and print hide the floating bar; a hidden element measures as an empty box at the page top.
  const bar = el.closest(".stage")?.querySelector(".stage-bar")?.getBoundingClientRect();
  const bottom = (bar && bar.height > 0 ? Math.min(bar.top, r.bottom) : r.bottom) - 8;
  const door = el.querySelector(".pd-door")!.getBoundingClientRect();
  // Same switch as the @container stage (min-aspect-ratio: 5/4) layout in art.css.
  if (r.width / r.height >= 5 / 4) return { top: r.top + 10, bottom, left: r.left + r.width * 0.46 + 10, right: r.right - 10 };
  return { top: r.top + door.width * 0.22, bottom, left: door.left + door.width * 0.09, right: door.right - door.width * 0.09 };
}

/** The date; a tap turns it over to the days left. */
function DateFlip({ iso }: { iso: string }) {
  const date = cardDateParts(iso);
  // Worked out on the first tap, so the server and the browser draw the same page.
  const [left, setLeft] = useState(0);
  const [turned, setTurned] = useState(false);
  return (
    <button
      type="button"
      className="pd-date"
      aria-pressed={turned}
      title="Tap for the days left"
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
        <span>{left > 0 ? "Only" : left < 0 ? "It was" : "It is"}</span> <b>{left === 0 ? "" : Math.abs(left)}</b>{" "}
        <span>{left === 0 ? "today" : `${Math.abs(left) === 1 ? "day" : "days"} ${left > 0 ? "to go" : "ago"}`}</span>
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
  const host = hostBlock(card);
  const venue = calm(card.venueName, "names");
  const city = calm(card.city, "names");
  const map = lite ? "" : mapsLinkFor(card);
  const names = [calm(card.name1, "names"), calm(card.name2, "names")] as const;
  const request = calm(`${host.request} ${host.occasion}`, "sentence");
  const longest = Math.max(...names.flatMap((name, i) => name.split(" ").map((word, k) => word.length + (i === 1 && k === 0 ? 2 : 0))));
  const [open, setOpen] = useState(false);
  const saidYes = useJustSaidYes(props.answer);
  const root = useRef<HTMLElement>(null);
  useFit(root, ".pd-hosts, .pd-when", limits, [card, party.displayName, party.ageGroup, lite]);

  return (
    <GuestStage {...props} toneClass={`tone-golden-${look.backdrop} tone-palace`}>
      <article
        ref={root}
        className={`pd pw-${look.backdrop} ${open || look.opening === "none" ? "is-open" : ""} ${saidYes ? "is-yes" : ""}`}
        data-age={party.ageGroup ?? "adult"}
        aria-label={party.displayName ? `Invitation for ${party.displayName}` : "Invitation"}
      >
        <header className="pd-hosts">
          {host.hosts[0] ? <p className="pd-host">{calm(host.hosts[0], "names")}</p> : null}
          {host.connector ? <p className="pd-soft">{calm(host.connector, "sentence")}</p> : null}
          {host.hosts[1] ? <p className="pd-host">{calm(host.hosts[1], "names")}</p> : null}
          <p className="pd-request">{host.hosts.length ? request : request.charAt(0).toUpperCase() + request.slice(1)}</p>
        </header>

        <h1 className="pd-names" style={{ "--len": Math.max(longest, 6) } as CSSProperties}>
          <span>{names[0]}</span>
          <span>
            <i>&amp;</i> {names[1]}
          </span>
        </h1>

        <div className="pd-view">
          <HallPicture backdrop={look.backdrop!} />
          {/* A tap on the doors starts the lamps again from dark. */}
          <HallLights key={String(open)} />
        </div>

        <section className="pd-when">
          <DateFlip key={card.date} iso={card.date} />
          <p className="pd-time">
            <TimeRange card={card} lead={cardDateParts(card.date).year} />
          </p>
          {card.subEvents.slice(0, CARD_EVENTS).map((s, i) => (
            <p key={i} className="pd-soft" data-fit-optional>
              {[calm(s.label, "names"), formatTime(s.time)].filter(Boolean).join(" at ")}
            </p>
          ))}
          {card.subEvents.length > CARD_EVENTS ? (
            <p className="pd-soft" data-fit-optional>
              + {card.subEvents.length - CARD_EVENTS} more in the schedule
            </p>
          ) : null}
          {venue ? (
            <p className="pd-venue">
              {map ? (
                <a href={map} target="_blank" rel="noopener noreferrer" title="Open in Google Maps">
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
            {lite || look.opening === "none" ? null : (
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
                  {party.displayName ? <b>{party.displayName}</b> : <b>Welcome</b>}
                  <span>Tap to open</span>
                </button>
              </div>
            )}
            <Doorway shape={look.arch as ArchShape} lit={!print && props.answer === "yes"} />
          </div>
        </div>
      </article>
    </GuestStage>
  );
}
