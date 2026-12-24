import "@fontsource/gloock/latin-400.css";
import "@fontsource/hanken-grotesk/latin-400.css";
import "@fontsource/hanken-grotesk/latin-600.css";
import { cardDateParts, formatTime, hostBlock, joinPlace, tidyText } from "@invite-me/api/invites/card";
import { Music2, VolumeX } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { useFit } from "../fit";
import { Invited } from "../invited";
import { GuestStage } from "../stage";
import { TimeRange } from "../time-range";
import type { GuestPageProps, GuestPartyView } from "../types";
import "./beira.css";
import { resolveLook } from "./config";
import { LakeView } from "./lake";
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
function salutation(name: string, age: string | null) {
  if (age === "teen") return `Hi ${name},`;
  if (age === "elder") return `Respected ${name},`;
  return `Dear ${name},`;
}

/** The seats kept for a named guest. Their name is already in the greeting. */
function seating(party: GuestPartyView) {
  return [party.seats > 1 ? `${party.seats} seats` : "", party.seatLabel ?? ""].filter(Boolean).join(", ");
}

/** Quiet music the guest switches on themselves. It never plays on its own. */
function MusicToggle() {
  const music = useRef<Music | null>(null);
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
      {on ? "Turn the music off" : "Play quiet music"}
    </button>
  );
}

/** The box the words must stay inside. The fit hook keeps the floating buttons clear by itself. */
function limits(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const lake = el.querySelector(".bd-view")!.getBoundingClientRect();
  // Same switch as the @container stage (min-aspect-ratio: 5/4) layout in beira.css: words stand left of the lake there.
  if (r.width / r.height >= 5 / 4) return { top: r.top + 10, bottom: lake.bottom - lake.height * (70 / 285) - 4, left: r.left + 14, right: lake.left - lake.width * 0.05 };
  return { top: r.top + 12, bottom: r.bottom - 12, left: r.left + 14, right: r.right - 14 };
}

/**
 * Beira Lake as a paper theatre on one screen: the sky is cut away sheet by sheet to the sun, Seema Malaka
 * stands on the water in front of it, and the date and place are on the nearest water.
 */
export function BeiraGuestPage(props: GuestPageProps) {
  const { card, party, lite = false, print = false } = props;
  const look = resolveLook(card.look);
  const date = cardDateParts(card.date);
  const host = hostBlock(card);
  const names = [calm(card.name1, "names"), calm(card.name2, "names")] as const;
  const request = calm(`${host.request} ${host.occasion}`, "sentence");
  const place = joinPlace(calm(card.venueName, "names"), calm(card.city, "names"));
  const seats = seating(party);
  const longest = Math.max(6, ...names.flatMap((n) => n.split(/\s+/).map((w) => w.length)));
  const root = useRef<HTMLElement>(null);
  useFit(root, ".bd-words, .bd-names, .bd-when", limits, [card, party.displayName, party.ageGroup, lite]);

  return (
    <GuestStage {...props} toneClass="tone-beira" infoExtra={look.music === "offer" && !lite ? <MusicToggle /> : null}>
      <article
        ref={root}
        className={`bd bd-hour bd-hour-${look.hour}`}
        data-age={party.ageGroup ?? "adult"}
        aria-label={party.displayName ? `Invitation for ${party.displayName}` : "Invitation"}
      >
        <header className="bd-words">
          {party.displayName ? <p className="bd-hello">{salutation(party.displayName, party.ageGroup)}</p> : null}
          {host.hosts.length ? (
            <p className="bd-hosts">
              {host.hosts[0] ? <span>{calm(host.hosts[0], "names")}</span> : null}
              {host.connector ? <i> {calm(host.connector, "sentence")} </i> : null}
              {host.hosts[1] ? <span>{calm(host.hosts[1], "names")}</span> : null}
            </p>
          ) : null}
          <p className="bd-request">{host.hosts.length ? request : request.charAt(0).toUpperCase() + request.slice(1)}</p>
        </header>

        <h1 className="bd-names" style={{ "--len": longest } as CSSProperties}>
          <span>{names[0]}</span>
          <i> and </i>
          <span>{names[1]}</span>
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
              {[calm(s.label, "names"), formatTime(s.time)].filter(Boolean).join(" at ")}
            </p>
          ))}
          {party.displayName ? seats ? <p>{seats}</p> : null : <Invited party={party} print={print} />}
        </section>
      </article>
    </GuestStage>
  );
}
