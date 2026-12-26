import { type CSSProperties, type ReactNode, useRef } from "react";

import { useCopy } from "../copy";
import { useJustSaidYes } from "../guest-kit";
import { GuestStage } from "../stage";
import type { ThumbArtProps } from "../thumb-text";
import type { GuestPageProps } from "../types";
import { Hosts, Name, posterWords, useBirthday, useWords, When } from "./kit";

/** `live` is false on posters, previews and paper, which show the finished card. `celebrate` turns true when the guest says yes. */
export type PartProps = { age?: number; live?: boolean; celebrate?: boolean };
type Design = {
  design: string;
  /** Another class for the colours the host picked. */
  tone?: string;
  /** The few objects round the edge of the paper. */
  around: (props: PartProps) => ReactNode;
  /** The one object between the birthday and the day, for the designs that have it. */
  middle?: (props: PartProps) => ReactNode;
};

/** One birthday card: a sheet of flat colour, one column of words, and a few objects round it. */
export function BirthdayCard({ design, tone = "", around, middle, ...props }: GuestPageProps & Design) {
  const { card, party, lite = false, print = false } = props;
  const { c } = useCopy();
  const { name, line } = useBirthday(props);
  const root = useRef<HTMLElement>(null);
  const live = !lite && !print;
  const parts = { age: card.age, live, celebrate: useJustSaidYes(props.answer) };
  useWords(root, props);
  return (
    <GuestStage {...props} toneClass={`tone-${design} ${tone}`}>
      <article ref={root} className={`by by-${design}`} data-live={live || undefined} data-age={party.ageGroup ?? "adult"} aria-label={party.displayName ? c.invitationFor(party.displayName) : c.invitation}>
        <div className="by-around" aria-hidden>
          {around(parts)}
        </div>
        <div className="by-words">
          <Hosts card={card} />
          <Name name={name} />
          <div className="by-line">
            <p>{line}</p>
          </div>
          {middle ? (
            <div className="by-middle" aria-hidden>
              {middle(parts)}
            </div>
          ) : null}
          <When {...props} />
        </div>
      </article>
    </GuestStage>
  );
}

/** The same card as a still poster. */
export function BirthdayPoster({ design, tone = "", around, middle, card, size }: ThumbArtProps & Design) {
  const { name, line, date } = posterWords(card, size === "sm");
  return (
    <div className={`tone-${design} ${tone} by by-${design} by-still`}>
      <div className="by-around">{around({ age: card.age })}</div>
      <div className="by-words">
        <Name name={name} as="p" />
        <div className="by-line">
          <p>{line}</p>
        </div>
        {middle ? <div className="by-middle">{middle({ age: card.age })}</div> : null}
        <p className="by-date">{date}</p>
      </div>
    </div>
  );
}

/** Where an object stands: its width and its distance from the edges it keeps to, in units, or as a share of the card. */
export type Place = { w: number; left?: number; right?: number; top?: number | string; bottom?: number | string; turn?: number; delay?: number };

export function place({ w, turn = 0, delay = 0, ...edges }: Place): CSSProperties {
  const at = Object.fromEntries(Object.entries(edges).map(([edge, value]) => [edge, typeof value === "number" ? `calc(var(--u) * ${value})` : value]));
  return { "--w": w, "--turn": `${turn}deg`, "--in": `${delay}s`, ...at } as CSSProperties;
}
