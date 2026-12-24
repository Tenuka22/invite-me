import "@fontsource/eczar/latin-500.css";
import "@fontsource/eczar/latin-700.css";
import "@fontsource/rakkas/latin-400.css";
import { cardDateParts, formatTime, hostBlock, tidyText } from "@invite-me/api/invites/card";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";

import { mapsLinkFor } from "../calendar";
import { useFit } from "../fit";
import { Invited } from "../invited";
import { GuestStage } from "../stage";
import { TimeRange } from "../time-range";
import type { GuestPageProps } from "../types";
import "./ceylon.css";
import { Block, Cloth, Hansa } from "./cloth";
import { resolveLook } from "./config";

const CARD_EVENTS = 2;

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

/** The bare cloth the words may fill: between the printed birds and the printed border. */
function limits(el: HTMLElement) {
  const box = el.querySelector(".cp-words")!.getBoundingClientRect();
  return { left: box.left - 1, right: box.right + 1, top: box.top - 1, bottom: box.bottom + 1 };
}

/** Lifts the block, turns it over, knocks it down twice and puts it aside. The new print shows while the wood covers it. */
function press(button: HTMLElement, onPrint: () => void) {
  const body = button.querySelector<HTMLElement>(".bp-body")!;
  const near = button.querySelector<HTMLElement>(".bp-shade-near")!;
  const far = button.querySelector<HTMLElement>(".bp-shade-far")!;
  const from = getComputedStyle(button).getPropertyValue("--rest");
  const down = "translate3d(-4%, -4%, 0) rotateX(0deg) rotateY(180deg) rotateZ(0deg) scale(1)";
  const knock = "translate3d(-4%, -4%, 0) rotateX(0deg) rotateY(180deg) rotateZ(0deg) scale(0.965)";
  const lift = "translate3d(-3%, -13%, 0) rotateX(-20deg) rotateY(188deg) rotateZ(0deg) scale(1.12)";
  const time = { duration: 1700 };
  const ease = "cubic-bezier(0.45, 0, 0.3, 1)";
  body.animate(
    [
      { transform: from, easing: ease },
      { transform: "translate3d(0, -20%, 0) rotateX(-6deg) rotateY(90deg) rotateZ(-3deg) scale(1.16)", offset: 0.16, easing: ease },
      { transform: down, offset: 0.33, easing: "ease-in" },
      { transform: knock, offset: 0.37, easing: "ease-out" },
      { transform: down, offset: 0.44, easing: "ease-in" },
      { transform: knock, offset: 0.49, easing: "ease-out" },
      { transform: down, offset: 0.56, easing: ease },
      { transform: lift, offset: 0.7, easing: ease },
      { transform: "var(--aside)" },
    ],
    time,
  );
  const touching = "translate(-3%, -3%)";
  near.animate(
    [
      { opacity: 1 },
      { opacity: 0, offset: 0.14 },
      { opacity: 0, transform: touching, offset: 0.26 },
      { opacity: 1, transform: touching, offset: 0.33 },
      { opacity: 1, transform: touching, offset: 0.56 },
      { opacity: 0, transform: touching, offset: 0.66 },
      { opacity: 0, transform: "var(--aside-near)", offset: 0.88 },
      { opacity: 1, transform: "var(--aside-near)" },
    ],
    time,
  );
  far.animate(
    [
      {},
      { transform: "translate(12%, 16%) scale(0.8, 1.04)", offset: 0.16 },
      { transform: "translate(0, 0)", offset: 0.33 },
      { transform: "translate(0, 0)", offset: 0.56 },
      { transform: "translate(10%, 12%) scale(1.06)", offset: 0.7 },
      { transform: "var(--aside-far)" },
    ],
    time,
  );
  const print = window.setTimeout(() => {
    navigator.vibrate?.([14, 170, 18]);
    onPrint();
  }, time.duration * 0.37);
  return () => window.clearTimeout(print);
}

/**
 * A length of handloom on the printing table. The opening is the carved block letting go of the first pair of
 * hansa; it then waits, carved side up, over the second. A tap (or a yes) prints that one too.
 */
export function CeylonGuestPage(props: GuestPageProps) {
  const { card, party, lite = false, print = false, answer } = props;
  const look = resolveLook(card.look);
  const date = cardDateParts(card.date);
  const host = hostBlock(card);
  const names = [calm(card.name1, "names"), calm(card.name2, "names")] as const;
  const longest = Math.max(...names.flatMap((name, i) => name.split(" ").map((word, k) => word.length + (i === 1 && k === 0 ? 1.6 : 0))));
  const place = [calm(card.venueName, "names"), calm(card.city, "names")].filter(Boolean).join(", ");
  const map = lite ? "" : mapsLinkFor(card);
  const request = calm(`${host.request} ${host.occasion}`, "sentence");

  // Someone who has already said yes, and a printed sheet, get the finished cloth.
  const [printed, setPrinted] = useState(print || answer === "yes");
  const block = useRef<HTMLButtonElement>(null);
  const cancel = useRef<(() => void) | undefined>(undefined);
  const stamp = useCallback(() => {
    cancel.current?.();
    if (!block.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return setPrinted(true);
    cancel.current = press(block.current, () => setPrinted(true));
  }, []);
  useEffect(() => () => cancel.current?.(), []);
  const before = useRef(answer);
  useEffect(() => {
    if (before.current !== answer && answer === "yes" && !printed) stamp();
    before.current = answer;
  }, [answer, printed, stamp]);

  const root = useRef<HTMLElement>(null);
  useFit(root, ".cp-intro, .cp-names, .cp-when", limits, [card, party.displayName, party.ageGroup, lite]);

  return (
    <GuestStage {...props} toneClass={`tone-ceylon-${look.palette}`}>
      <article
        ref={root}
        className="cp bp bp-table"
        data-palette={look.palette}
        data-age={party.ageGroup ?? "adult"}
        aria-label={party.displayName ? `Invitation for ${party.displayName}` : "Invitation"}
      >
        <div className="cp-sheet">
          <Cloth />
          <div className="cp-frieze">
            <Hansa />
            <Hansa line={printed} />
            {print ? null : (
              <button
                ref={block}
                type="button"
                className="cp-block bp-block"
                data-aside={printed}
                disabled={lite}
                aria-label="Print the second pair of birds with the block"
                title="Tap to print"
                onClick={stamp}
              >
                <Block />
              </button>
            )}
          </div>
          <i className="cp-beads bp-beads" aria-hidden />

          <div className="cp-words">
            <header className="cp-intro">
              {party.displayName ? <p className="cp-hello">{salutation(party.displayName, party.ageGroup)}</p> : null}
              {host.hosts.length ? (
                <p className="cp-hosts">
                  <span>{calm(host.hosts[0]!, "names")}</span>
                  {host.hosts[1] ? (
                    <span>
                      <small>{calm(host.connector, "sentence")}</small> {calm(host.hosts[1], "names")}
                    </span>
                  ) : null}
                </p>
              ) : null}
              <p className="cp-request">
                {host.hosts.length ? request : request.charAt(0).toUpperCase() + request.slice(1)}
              </p>
            </header>

            <h1 className="cp-names bp-worn" style={{ "--len": Math.max(longest, 7) } as CSSProperties}>
              <span>{names[0]}</span>
              <span>&amp;&nbsp;{names[1]}</span>
            </h1>

            <div className="cp-when">
              <p className="cp-day">
                <b>{date.day}</b>
                <span>
                  {calm(date.month, "names")}
                  <br />
                  {date.year}
                </span>
              </p>
              <p className="cp-time">
                {calm(date.weekday, "names")}
                {card.timeFrom.trim() || card.timeTo.trim() ? ", " : null}
                <TimeRange card={card} />
              </p>
              {place ? (
                <p>
                  {map ? (
                    <a href={map} target="_blank" rel="noopener noreferrer" title="Open in Google Maps">
                      {place}
                    </a>
                  ) : (
                    <span>{place}</span>
                  )}
                </p>
              ) : null}
              {card.subEvents.slice(0, CARD_EVENTS).map((s, i) => (
                <p key={i} className="cp-event" data-fit-optional>
                  {[calm(s.label, "names"), formatTime(s.time)].filter(Boolean).join(" at ")}
                </p>
              ))}
              <Invited party={party} print={print} />
            </div>
          </div>

          <i className="cp-panel bp-panel" aria-hidden />
        </div>
      </article>
    </GuestStage>
  );
}
