import "@fontsource/gemunu-libre/latin-800.css";
import "@fontsource/hanken-grotesk/latin-400.css";
import "@fontsource/hanken-grotesk/latin-600.css";
import "@fontsource/hanken-grotesk/latin-700.css";
import { cardDateParts, formatTime, hostBlock, tidyText, timeRange } from "@invite-me/api/invites/card";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { useFit } from "../fit";
import { Invited } from "../invited";
import { GuestStage } from "../stage";
import { TimeRange } from "../time-range";
import type { GuestPageProps } from "../types";
import { resolveLook } from "./config";
import "./tiles.css";
import { TileWall } from "./wall";

const CARD_EVENTS = 2;
/** The one tile in each wall that rests with its carved face out. */
const TOP_FACE = [3];
const LOWER_FACE = [17];

/** Lines typed in capitals are set in mixed case, which reads faster. Anything already mixed stays as typed. */
function calm(text: string, mode: "names" | "sentence") {
  const line = tidyText(text);
  if (line !== line.toUpperCase()) return line;
  const lower = line.toLowerCase();
  return mode === "names" ? lower.replace(/(^|[\s.(-])\p{L}/gu, (c) => c.toUpperCase()) : lower;
}

function salutation(name: string, age: string | null) {
  if (age === "teen") return `Hi ${name},`;
  if (age === "elder") return `Respected ${name},`;
  return `Dear ${name},`;
}

/** The box the words must stay inside: the card, with the plate's own rim clear of the buttons. */
function limits(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const rim = el.querySelector(".st-plate")!.getBoundingClientRect().bottom - el.querySelector(".st-plate-words")!.getBoundingClientRect().bottom;
  // Previews and print hide the floating bar; a hidden element measures as an empty box at the page top.
  const bar = el.closest(".stage")?.querySelector(".stage-bar")?.getBoundingClientRect();
  return { left: r.left + 8, right: r.right - 8, top: r.top + 8, bottom: (bar && bar.height > 0 ? Math.min(bar.top, r.bottom) : r.bottom) - rim - 10 };
}

/** The width the names are set for: the longest word, or half the longer name so that neither takes more than two lines or so. */
function nameLength(first: string, second: string) {
  const words = [...first.split(/\s+/), ...second.split(/\s+/).map((w, i) => (i ? w : `& ${w}`))];
  return Math.max(6, ...words.map((w) => w.length), Math.max(first.length, second.length + 2) / 2);
}

/** True once the guest says yes on this visit, so a returning guest does not see it again. */
function useJustSaidYes(answer: string) {
  const before = useRef(answer);
  const [yes, setYes] = useState(false);
  useEffect(() => {
    if (before.current !== answer) setYes(answer === "yes");
    before.current = answer;
  }, [answer]);
  return yes;
}

/**
 * The front wall of the couple's house. Their names are raised letters on the glazed wall and the date is
 * the number plate. Every patterned tile has a carved Sanni face on its back: the wall opens with the
 * faces out, a tap turns a tile, and all of them look out again when the guest says yes.
 */
export function SanniGuestPage(props: GuestPageProps) {
  const { card, party, lite = false } = props;
  const look = resolveLook(card.look);
  const date = cardDateParts(card.date);
  const host = hostBlock(card);
  const [venue, city] = [calm(card.venueName, "names"), calm(card.city, "names")];
  // "Mr." and "&" stay on the line of the name they belong to.
  const hosts = [calm(host.hosts[0] ?? "", "names"), calm(host.connector, "sentence"), calm(host.hosts[1] ?? "", "names")].filter(Boolean).join(" ").replace(/\s&\s/g, "\u00a0&\u00a0").replace(/\b(Mrs?|Ms|Dr|Rev)\.\s/g, "$1.\u00a0");
  const request = calm(`${host.request} ${host.occasion}`, "sentence");
  const saidYes = useJustSaidYes(props.answer);
  const root = useRef<HTMLElement>(null);
  useFit(root, ".st-say, .st-plate-words", limits, [card, party.displayName, party.ageGroup, lite]);

  return (
    <GuestStage {...props} toneClass={`tone-sanni-${look.palette}`}>
      <article
        ref={root}
        className="st"
        data-palette={look.palette}
        data-age={party.ageGroup ?? "adult"}
        aria-label={party.displayName ? `Invitation for ${party.displayName}` : "Invitation"}
      >
        <div className="st-frieze">
          <TileWall rows={2} faces={TOP_FACE} peek={2} yes={saidYes} still={lite} />
        </div>
        <i className="st-rope" aria-hidden />

        <header className="st-head">
          <div className="st-say">
            {party.displayName ? <p className="st-hello">{salutation(party.displayName, party.ageGroup)}</p> : null}
            <h1 className="st-names" style={{ "--len": nameLength(card.name1.trim(), card.name2.trim()) } as CSSProperties}>
              <span>{card.name1}</span>
              <span>
                <i>&amp;</i>
                {`\u00a0${card.name2.trim()}`}
              </span>
            </h1>
            <div className="st-ask">
              {hosts ? <p className="st-hosts">{hosts}</p> : null}
              <p data-fit-optional>{request.charAt(0).toUpperCase() + request.slice(1)}</p>
            </div>
          </div>
        </header>
        <i className="st-rope" aria-hidden />

        <div className="st-lower">
          <TileWall rows={8} from={2} faces={LOWER_FACE} yes={saidYes} still={lite} />
          <div className="st-plate">
            <div className="st-plate-words">
              <p className="st-day">
                <b>{date.day}</b>
                <span>
                  {date.month}
                  <br />
                  {date.year}
                </span>
              </p>
              <p className="st-time">
                {calm(date.weekday, "names")}
                {timeRange(card) ? ", " : null}
                <TimeRange card={card} />
              </p>
              {venue || city ? (
                <p className="st-place">
                  <b>{venue || city}</b>
                  {venue && city ? <span>{city}</span> : null}
                </p>
              ) : null}
              {card.subEvents.slice(0, CARD_EVENTS).map((s, i) => (
                <p key={i} className="st-event" data-fit-optional>
                  {[calm(s.label, "names"), formatTime(s.time)].filter(Boolean).join(" at ")}
                </p>
              ))}
              <Invited party={party} print={props.print} />
            </div>
          </div>
        </div>
      </article>
    </GuestStage>
  );
}
