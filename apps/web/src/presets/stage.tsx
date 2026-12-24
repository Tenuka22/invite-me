import { type Card, cardDateParts, formatTime, tidyText, timeRange } from "@invite-me/api/invites/card";
import { Badge } from "@invite-me/ui/components/badge";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { Sheet } from "@invite-me/ui/components/sheet";
import { ArtCredit } from "./art-credit";
import { Tab, Tabs, TabsList, TabsPanel } from "@invite-me/ui/components/tabs";
import { CalendarPlus, Check, CircleHelp, Compass, Info, MapPin, Minus, Phone, Plus, Share2, X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { downloadCalendar, mapsLinkFor } from "./calendar";
import "./stage.css";
import { Tour, useFirstVisit } from "./tour";
import type { GuestPageProps, RsvpAnswer } from "./types";
import { VenueMap } from "./venue-map";

const BADGE: Record<string, { status: "neutral" | "success" | "warning" | "danger"; label: string }> = {
  pending: { status: "neutral", label: "No reply yet" },
  yes: { status: "success", label: "You're coming" },
  maybe: { status: "warning", label: "Maybe" },
  no: { status: "danger", label: "Can't come" },
};

/** Days left, counted up by a rolling number. Computed after mount so server and client agree. */
function DaysToGo({ iso }: { iso: string }) {
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    const ms = new Date(`${iso}T00:00:00`).getTime() - Date.now();
    setDays(Number.isFinite(ms) ? Math.ceil(ms / 86_400_000) : null);
  }, [iso]);
  if (days === null || days < 0) return <p className="stage-big">The celebration is here</p>;
  if (days === 0) return <p className="stage-big">Today</p>;
  return (
    <p className="stage-count-down">
      <AnimatedNumber value={days} /> <span>{days === 1 ? "day" : "days"} to go</span>
    </p>
  );
}

async function shareInvitation(card: Card, name: string) {
  const data = { title: `${card.name1} & ${card.name2}`, text: `${name}, you're invited.`, url: window.location.href };
  try {
    if (navigator.share) await navigator.share(data);
    else await navigator.clipboard.writeText(window.location.href);
  } catch {
    // the guest closed the share sheet
  }
}

const ANSWERS: { status: RsvpAnswer; label: string; icon: typeof Check }[] = [
  { status: "yes", label: "Yes, we'll come", icon: Check },
  { status: "maybe", label: "Not sure yet", icon: CircleHelp },
  { status: "no", label: "Can't make it", icon: X },
];

const CONFIRMED: Record<string, { title: string; detail: string }> = {
  yes: { title: "You're coming", detail: "We can't wait to celebrate with you." },
  maybe: { title: "Maybe", detail: "Please tell us when you know." },
  no: { title: "Not coming", detail: "You'll be missed. Thank you for letting us know." },
};

const CTA: Record<string, string> = {
  pending: "Will you attend?",
  yes: "Coming · Change",
  maybe: "Maybe · Change",
  no: "Not coming · Change",
};

function titleCase(text: string) {
  return text.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

export type StageProps = GuestPageProps & {
  /** CSS class that sets the `--st-*` colours for this design and look. */
  toneClass: string;
  /** The card artwork. It fills the stage above the floating buttons. */
  children: ReactNode;
  /** Extra controls for the info sheet (for example a music switch). */
  infoExtra?: ReactNode;
  /** Controls floating in the corner (for example a music button). */
  corner?: ReactNode;
};

/**
 * One screen, never scrolled. The preset draws the card; this frame adds the floating
 * "Will you attend?" button, an info drawer, and a first-visit guide. `lite` leaves out
 * everything heavy so previews paint immediately.
 */
export function GuestStage({
  card,
  party,
  answer,
  pending,
  onAnswer,
  lite = false,
  toneClass,
  children,
  infoExtra,
  corner,
  answerError,
}: StageProps) {
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [headCount, setHeadCount] = useState(party.seats);
  const first = useFirstVisit(!lite);
  const [touring, setTouring] = useState(false);
  const [changing, setChanging] = useState(false);
  const [savedHead, setSavedHead] = useState<number | null>(null);
  const date = cardDateParts(card.date);
  const barRef = useRef<HTMLDivElement>(null);

  // The guide opens itself once for a new guest, after the card has drawn in.
  useEffect(() => {
    if (!first.isFirst) return;
    const id = window.setTimeout(() => setTouring(true), 1400);
    return () => window.clearTimeout(id);
  }, [first.isFirst]);

  const finishTour = useCallback(() => {
    setTouring(false);
    first.markSeen();
  }, [first]);

  // Publish the bar's height so the shared toaster sits above it, as the host shell does; the scrolling stage pads its bottom by the same height.
  useLayoutEffect(() => {
    const bar = barRef.current;
    const stage = bar?.closest<HTMLElement>(".stage");
    if (!bar || !stage) return;
    const root = document.documentElement.style;
    const publish = () => {
      root.setProperty("--bar-small", `${bar.offsetHeight}px`);
      stage.style.setProperty("--bar-measured", `${bar.offsetHeight}px`);
    };
    const ro = new ResizeObserver(publish);
    ro.observe(bar);
    publish();
    return () => {
      ro.disconnect();
      root.removeProperty("--bar-small");
      stage.style.removeProperty("--bar-measured");
    };
  }, []);

  return (
    <div className={`stage ${toneClass} ${lite ? "is-lite" : ""}`}>
      <div className="stage-art" data-tour="card">
        {children}
      </div>
      {corner}

      <div className="stage-bar" hidden={lite} ref={barRef}>
        {touring ? <Tour onDone={finishTour} /> : null}
        <button type="button" className="stage-cta" data-tour="rsvp" onClick={() => setRsvpOpen(true)}>
          {CTA[answer] ?? CTA.pending}
        </button>
        <button type="button" className="stage-more" data-tour="more" aria-label="More information" onClick={() => setInfoOpen(true)}>
          <Info className="size-6" aria-hidden />
        </button>
      </div>

      <Sheet open={rsvpOpen} onOpenChange={setRsvpOpen} title="Will you attend?" className={`stage-sheet ${toneClass}`}>
        <div className="stage-sheet-body">
          <p role="status" aria-live="polite" className="sr-only">
            {CONFIRMED[answer] ? `${CONFIRMED[answer].title}. ${CONFIRMED[answer].detail}` : ""}
          </p>
          {CONFIRMED[answer] ? (
            <div className="stage-confirm">
              <span className="stage-confirm-icon">
                <Check className="size-6" aria-hidden />
              </span>
              <div>
                <p className="stage-confirm-title">
                  {CONFIRMED[answer].title}
                  {answer === "yes" && savedHead !== null ? ` · ${savedHead} of ${party.seats}` : ""}
                </p>
                <p className="stage-confirm-detail">{CONFIRMED[answer].detail}</p>
              </div>
            </div>
          ) : null}
          {answer === "pending" || changing || pending !== undefined ? (
            <>
              {party.seats > 1 ? (
                <div className="stage-count" role="group" aria-label="How many of you are coming">
                  <span className="stage-label">Coming</span>
                  <button type="button" className="stage-round" aria-label="One fewer" disabled={headCount <= 1} onClick={() => setHeadCount((n) => Math.max(1, n - 1))}>
                    <Minus className="size-5" aria-hidden />
                  </button>
                  <output key={headCount} aria-live="polite">
                    {headCount}
                  </output>
                  <button type="button" className="stage-round" aria-label="One more" disabled={headCount >= party.seats} onClick={() => setHeadCount((n) => Math.min(party.seats, n + 1))}>
                    <Plus className="size-5" aria-hidden />
                  </button>
                  <span className="stage-label">of {party.seats}</span>
                </div>
              ) : null}
              <div className="stage-answers">
                {ANSWERS.map(({ status, label, icon: Icon }) => (
                  <button
                    key={status}
                    type="button"
                    className={status === "yes" && answer === "pending" ? "stage-answer is-primary" : "stage-answer"}
                    aria-pressed={answer === status}
                    aria-busy={pending === status || undefined}
                    disabled={pending !== undefined}
                    onClick={() => {
                      setChanging(false);
                      setSavedHead(headCount);
                      onAnswer(status, headCount);
                    }}
                  >
                    {pending === status ? "Saving" : <><Icon className="size-5" strokeWidth={1.75} aria-hidden />{label}</>}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button type="button" className="stage-action" onClick={() => setChanging(true)}>
              Change answer
            </button>
          )}
          {answerError ? (
            <p className="stage-error" role="alert">
              {answerError}
            </p>
          ) : null}
        </div>
      </Sheet>

      <Sheet open={infoOpen} onOpenChange={setInfoOpen} snapPoints={[0.7, 0.95]} title="The details" className={`stage-sheet ${toneClass}`}>
        <div className="stage-sheet-body">
          <header className="stage-head">
            <DaysToGo iso={card.date} />
            <Badge tone={BADGE[answer]?.status ?? "neutral"}>
              {BADGE[answer]?.label ?? "No reply yet"}
            </Badge>
          </header>

          <Tabs defaultValue="details">
            <TabsList variant="segmented" aria-label="Invitation details" className="w-full [&_[role=tab]]:flex-1 [&_[role=tab]]:justify-center">
              <Tab value="details">Details</Tab>
              <Tab value="schedule">Schedule</Tab>
              <Tab value="contact">Contact</Tab>
            </TabsList>

            <TabsPanel value="details">
              <div className="stage-tab">
                <section className="stage-block">
                  <p className="stage-label">When</p>
                  <p className="stage-big">
                    {titleCase(date.weekday)}, <span style={{ whiteSpace: "nowrap" }}>{date.day} {titleCase(date.month)} {date.year}</span>
                  </p>
                  {timeRange(card) ? <p>{timeRange(card)}</p> : null}
                </section>
                <section className="stage-block">
                  {card.venueName.trim() || card.city.trim() ? (
                    <>
                      <p className="stage-label">Where</p>
                      {tidyText(card.venueName) ? <p className="stage-big">{titleCase(tidyText(card.venueName))}</p> : null}
                      {tidyText(card.city) ? <p className="stage-muted">{titleCase(tidyText(card.city))}</p> : null}
                    </>
                  ) : null}
                  {!lite && card.venueGeo ? (
                    <VenueMap lat={card.venueGeo.lat} lng={card.venueGeo.lng} label={`${card.venueName}, ${card.city}`} />
                  ) : null}
                  <div className="stage-actions">
                    {mapsLinkFor(card) ? (
                      <a className="stage-action is-primary" href={mapsLinkFor(card)} target="_blank" rel="noopener noreferrer">
                        <MapPin className="size-5" aria-hidden /> Open in Google Maps
                      </a>
                    ) : null}
                    <button type="button" className="stage-action" onClick={() => downloadCalendar(card)}>
                      <CalendarPlus className="size-5" aria-hidden /> Add to calendar
                    </button>
                  </div>
                </section>
                {party.seatLabel || card.rules || party.rules ? (
                  <section className="stage-block">
                    {party.seatLabel ? (
                      <p>
                        <span className="stage-label">Your seat</span>
                        <br />
                        {party.seatLabel}
                      </p>
                    ) : null}
                    {card.rules ? <p>{card.rules}</p> : null}
                    {party.rules ? <p>{party.rules}</p> : null}
                  </section>
                ) : null}
              </div>
            </TabsPanel>

            <TabsPanel value="schedule">
              <ol className="stage-tab stage-timeline">
                {card.subEvents.map((s, i) => (
                  <li key={i}>
                    <time>{formatTime(s.time)}</time>
                    <span>{titleCase(s.label)}</span>
                  </li>
                ))}
                {card.timeFrom.trim() ? (
                  <li>
                    <time>{formatTime(card.timeFrom)}</time>
                    <span>{card.venueName.trim() ? `Celebration begins at ${titleCase(card.venueName)}` : "Celebration begins"}</span>
                  </li>
                ) : null}
                {card.timeTo.trim() ? (
                  <li>
                    <time>{formatTime(card.timeTo)}</time>
                    <span>Celebration ends</span>
                  </li>
                ) : null}
              </ol>
            </TabsPanel>

            <TabsPanel value="contact">
              <div className="stage-tab">
                <section className="stage-block">
                  <p className="stage-label">Questions about the day</p>
                  <div className="stage-actions">
                    {card.rsvpContacts.map((c, i) => (
                      <a key={i} className="stage-action is-primary" href={`tel:${c.phone.replace(/\s/g, "")}`}>
                        <Phone className="size-5" aria-hidden /> Call {titleCase(c.name)}
                      </a>
                    ))}
                  </div>
                </section>
                {lite ? null : (
                  <div className="stage-actions">
                    <button type="button" className="stage-action" onClick={() => void shareInvitation(card, party.displayName)}>
                      <Share2 className="size-5" aria-hidden /> Share this invitation
                    </button>
                    {infoExtra}
                    <button type="button"
                      className="stage-action"
                      onClick={() => {
                        setInfoOpen(false);
                        setTouring(true);
                      }}
                    >
                      <Compass className="size-5" aria-hidden /> Show me around again
                    </button>
                  </div>
                )}
                <ArtCredit preset={card.preset} className="mt-6 text-pretty text-label" />
              </div>
            </TabsPanel>
          </Tabs>
        </div>
      </Sheet>
    </div>
  );
}
