import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import "@fontsource/hanken-grotesk/latin-400.css";
import "@fontsource/hanken-grotesk/latin-600.css";
import { cardDateParts, formatTime, hostBlock } from "@invite-me/api/invites/card";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { mapsLinkFor } from "../calendar";
import { useFit } from "../fit";
import { calm, daysLeft, useJustSaidYes } from "../guest-kit";
import { Invited } from "../invited";
import { GuestStage } from "../stage";
import { TimeRange } from "../time-range";
import type { GuestPageProps } from "../types";
import { resolveLook } from "./config";
import { HANG, Headpiece, Necklaces, Padakkam } from "./jewellery";
import { useSway } from "./sway";
import "./art.css";

const CARD_EVENTS = 2;
const GEMS: Record<string, string> = { ruby: "kb-ruby", sapphire: "kb-sapphire", pearl: "kb-pearl-stones" };

/** The box the words must stay inside: under the headpiece and above the buttons. */
function limits(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  // Previews and print hide the floating bar; a hidden element measures as an empty box at the page top.
  const bar = el.closest(".stage")?.querySelector(".stage-bar")?.getBoundingClientRect();
  const bottom = (bar && bar.height > 0 ? Math.min(bar.top, r.bottom) : r.bottom) - 8;
  const sides = { bottom, left: r.left + 10, right: r.right - 10 };
  // Same switch as the @container stage (min-aspect-ratio: 5/4) layout in art.css.
  if (r.width / r.height >= 5 / 4) return { ...sides, top: r.top + 10, left: r.left + r.width * 0.46 + 10 };
  return { ...sides, top: r.top + (el.querySelector(".ga-head .kb")!.getBoundingClientRect().width * 112) / 390 };
}

/** The date on the great pendant; a tap turns it over to the days left. */
function DatePendant({ iso }: { iso: string }) {
  const date = cardDateParts(iso);
  // Worked out on the first tap, so the server and the browser draw the same page.
  const [left, setLeft] = useState(0);
  const [turned, setTurned] = useState(false);
  return (
    <button
      type="button"
      className="ga-coin"
      aria-pressed={turned}
      title="Tap for the days left"
      onClick={() => {
        setLeft(daysLeft(iso));
        setTurned((t) => !t);
      }}
    >
      <span className="ga-face ga-face-front" aria-hidden={turned}>
        <Padakkam />
        <span>{calm(date.weekday, "names").slice(0, 3)}</span> <b>{date.day}</b> <span>{calm(date.month, "names").slice(0, 3)}</span>
      </span>
      <span className="ga-face ga-face-back" aria-hidden={!turned}>
        <Padakkam />
        <span>{left > 0 ? "In" : left < 0 ? "Days" : ""}</span> <b>{left === 0 ? "" : Math.abs(left)}</b>{" "}
        <span className="ga-unit">{left === 0 ? "Today" : left < 0 ? "ago" : left === 1 ? "day" : "days"}</span>
      </span>
    </button>
  );
}

/**
 * The invitation is dressed as a Kandyan bride: the nalalpatiya with its sun and moon across the top, and
 * the seven necklaces under the couple's names, ending in a pendant that carries the date. The necklaces are
 * laid on one by one, swing when brushed, and dance when the guest says yes.
 */
export function GoldenGuestPage(props: GuestPageProps) {
  const { card, party, lite = false, print = false } = props;
  const look = resolveLook(card.look);
  const date = cardDateParts(card.date);
  const host = hostBlock(card);
  const venue = calm(card.venueName, "names");
  const city = calm(card.city, "names");
  const map = lite ? "" : mapsLinkFor(card);
  const names = [calm(card.name1, "names"), calm(card.name2, "names")] as const;
  const request = calm(`${host.request} ${host.occasion}`, "sentence");
  const longest = Math.max(...names.flatMap((name, i) => name.split(" ").map((word, k) => word.length + (i === 1 && k === 0 ? 2 : 0))));
  const { pendant, strandRef, push, pushAll, brush } = useSway(HANG, !lite);
  const saidYes = useJustSaidYes(props.answer);
  const root = useRef<HTMLElement>(null);
  useFit(root, ".ga-hosts, .ga-when", limits, [card, party.displayName, party.ageGroup, lite]);
  useEffect(() => {
    if (saidYes) pushAll(46);
  }, [saidYes, pushAll]);

  return (
    <GuestStage {...props} toneClass={`tone-golden-${look.backdrop} tone-kandy`}>
      <article
        ref={root}
        className={`ga kb-${look.backdrop} ${GEMS[look.gem!]}`}
        data-age={party.ageGroup ?? "adult"}
        aria-label={party.displayName ? `Invitation for ${party.displayName}` : "Invitation"}
      >
        <div className="ga-head">
          <Headpiece />
        </div>

        <header className="ga-hosts">
          {host.hosts[0] ? <p className="ga-host">{calm(host.hosts[0], "names")}</p> : null}
          {host.connector ? <p className="ga-soft">{calm(host.connector, "sentence")}</p> : null}
          {host.hosts[1] ? <p className="ga-host">{calm(host.hosts[1], "names")}</p> : null}
          <p className="ga-request">{host.hosts.length ? request : request.charAt(0).toUpperCase() + request.slice(1)}</p>
        </header>

        <div className="ga-couple">
          <h1 className="ga-names" style={{ "--len": Math.max(longest, 6) } as CSSProperties}>
            <span>{names[0]}</span>
            <span>
              <i>&amp;</i> {names[1]}
            </span>
          </h1>
          <div
            className="ga-neck"
            {...brush}
            onAnimationEnd={(e) => {
              // A necklace that has just landed swings a little, each the other way from the last.
              const strand = e.animationName === "ga-lay-on" ? (e.target as Element).getAttribute("data-strand") : null;
              if (strand !== null) push(Number(strand), Number(strand) % 2 ? 11 : -11);
            }}
          >
            <Necklaces light={look.strands === "three"} strandRef={strandRef} />
            <div className="ga-hang">
              <div ref={pendant} className="ga-pendant">
                <DatePendant key={card.date} iso={card.date} />
              </div>
            </div>
          </div>
        </div>

        <section className="ga-when">
          <p className="ga-time">
            {calm(date.weekday, "names")}, {date.day} {calm(date.month, "names")} {date.year}
          </p>
          <p className="ga-time">
            <TimeRange card={card} />
          </p>
          {card.subEvents.slice(0, CARD_EVENTS).map((s, i) => (
            <p key={i} className="ga-soft" data-fit-optional>
              {[calm(s.label, "names"), formatTime(s.time)].filter(Boolean).join(" at ")}
            </p>
          ))}
          {card.subEvents.length > CARD_EVENTS ? (
            <p className="ga-soft" data-fit-optional>
              + {card.subEvents.length - CARD_EVENTS} more in the schedule
            </p>
          ) : null}
          {venue ? (
            <p className="ga-venue">
              {map ? (
                <a href={map} target="_blank" rel="noopener noreferrer" title="Open in Google Maps">
                  {venue}
                </a>
              ) : (
                <span>{venue}</span>
              )}
            </p>
          ) : null}
          {city ? <p className="ga-soft">{city}</p> : null}
          <Invited party={party} print={print} />
        </section>
      </article>
    </GuestStage>
  );
}
