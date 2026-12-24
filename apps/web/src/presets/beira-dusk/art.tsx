import "@fontsource/gloock/latin-400.css";
import "@fontsource/hanken-grotesk/latin-400.css";
import "@fontsource/hanken-grotesk/latin-600.css";
import { joinPlace, tidyText } from "@invite-me/api/invites/card";
import { Music2, VolumeX } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { useFit } from "../fit";
import { datePartsFor, formatTimeFor, hostsFor, langOf, nameUnits, useCopy } from "../copy";
import { Invited } from "../invited";
import { GuestStage } from "../stage";
import { TimeRange } from "../time-range";
import type { GuestPageProps } from "../types";
import "./beira.css";
import { resolveLook } from "./config";
import { isWide, LakeView } from "./lake";
import { type Music, startMusic } from "./music";

const CARD_EVENTS = 2;

/** Lines typed in capitals are set in mixed case, which reads faster. Anything already mixed stays as typed. */
function calm(text: string, mode: "names" | "sentence") {
  const line = tidyText(text);
  if (line !== line.toUpperCase()) return line;
  const lower = line.toLowerCase();
  return mode === "names" ? lower.replace(/(^|[\s.(-])\p{L}/gu, (c) => c.toUpperCase()) : lower;
}

/** How the card greets this party, by the age group the host chose. */
/** Quiet music the guest switches on themselves. It never plays on its own. */
function MusicToggle() {
  const music = useRef<Music | null>(null);
  const { c } = useCopy();
  const [on, setOn] = useState(false);
  useEffect(() => () => music.current?.stop(), []);
  return (
    <button
      type="button"
      className="stage-action"
      aria-pressed={on}
      onClick={() => {
        if (on) {
          music.current?.stop();
          music.current = null;
        } else {
          music.current = startMusic();
        }
        setOn(!on);
      }}
    >
      {on ? <VolumeX className="size-5" aria-hidden /> : <Music2 className="size-5" aria-hidden />}
      {on ? c.musicOff : c.musicOn}
    </button>
  );
}

/** The box the words must stay inside. The fit hook keeps the floating buttons clear by itself. */
function limits(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  if (isWide(el)) {
    // The words stay on the front sheet of sky: above its low edge (36 of the 215 units of sky) and left of its climb.
    const sheet = el.querySelector(".bd-plane-s0")!.getBoundingClientRect();
    return { top: r.top + 12, bottom: sheet.top + sheet.height * (179 / 285) - 8, left: r.left + r.width * 0.03, right: r.left + r.width * 0.475 };
  }
  return { top: r.top + 12, bottom: r.bottom - 12, left: r.left + 14, right: r.right - 14 };
}

/**
 * Beira Lake as a paper theatre on one screen: the sky is cut away sheet by sheet to the sun, Seema Malaka
 * stands on the water in front of it, and the date and place are on the nearest water.
 */
export function BeiraGuestPage(props: GuestPageProps) {
  const { card, party, lite = false, print = false } = props;
  const look = resolveLook(card.look);
  const { locale, c } = useCopy();
  const host = hostsFor(card, locale);
  const date = datePartsFor(card.date, locale);
  const names = [calm(card.name1, "names"), calm(card.name2, "names")] as const;
  const request = calm(host.lines, "sentence");
  const place = joinPlace(calm(card.venueName, "names"), calm(card.city, "names"));
  const seats = [party.seats > 1 ? c.seats(party.seats) : "", party.seatLabel ?? ""].filter(Boolean).join(", ");
  const longest = Math.max(6, ...names.flatMap((n) => n.split(/\s+/).map(nameUnits)));
  const root = useRef<HTMLElement>(null);
  useFit(root, ".bd-words, .bd-names, .bd-when", limits, [card, party.displayName, party.ageGroup, lite, locale]);

  return (
    <GuestStage {...props} toneClass="tone-beira" infoExtra={look.music === "offer" && !lite ? <MusicToggle /> : null}>
      <article
        ref={root}
        className={`bd bd-hour bd-hour-${look.hour}`}
        data-age={party.ageGroup ?? "adult"}
        aria-label={party.displayName ? c.invitationFor(party.displayName) : c.invitation}
      >
        <header className="bd-words">
          {party.displayName ? <p className="bd-hello">{c.greet(party.displayName, party.ageGroup)}</p> : null}
          {host.hosts.length ? (
            <p className="bd-hosts">
              {host.hosts[0] ? <span lang={langOf(host.hosts[0])}>{calm(host.hosts[0], "names")}</span> : null}
              {host.connector ? <i> {calm(host.connector, "sentence")} </i> : null}
              {host.hosts[1] ? <span lang={langOf(host.hosts[1])}>{calm(host.hosts[1], "names")}</span> : null}
            </p>
          ) : null}
          <p className="bd-request">{host.hosts.length ? request : request.charAt(0).toUpperCase() + request.slice(1)}</p>
        </header>

        <h1 className="bd-names" style={{ "--len": longest } as CSSProperties}>
          <span lang={langOf(names[0])}>{names[0]}</span>
          <i> {c.nameJoin} </i>
          <span lang={langOf(names[1])}>{names[1]}</span>
        </h1>

        <LakeView root={root} yes={!print && props.answer === "yes"} still={lite} />

        <section className="bd-when">
          <p className="bd-date">
            {calm(date.weekday, "names")}, <span>{date.day} {calm(date.month, "names")} {date.year}</span>
          </p>
          <p className="bd-time">
            <TimeRange card={card} />
          </p>
          {place ? <p className="bd-place">{place}</p> : null}
          {card.subEvents.slice(0, CARD_EVENTS).map((s, i) => (
            <p key={i} data-fit-optional>
              {c.eventAt(calm(s.label, "names"), formatTimeFor(s.time, locale))}
            </p>
          ))}
          {party.displayName ? seats ? <p>{seats}</p> : null : <Invited party={party} print={print} />}
        </section>
      </article>
    </GuestStage>
  );
}
