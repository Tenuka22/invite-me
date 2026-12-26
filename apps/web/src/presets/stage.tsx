import { type Card, honourees, secondVenue, tidyText, venueDetails } from "@invite-me/api/invites/card";
import { Badge } from "@invite-me/ui/components/badge";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { Sheet } from "@invite-me/ui/components/sheet";
import { ArtCredit } from "./art-credit";
import { Tab, Tabs, TabsList, TabsPanel } from "@invite-me/ui/components/tabs";
import { CalendarPlus, Check, CircleHelp, Info, MapPin, Minus, Phone, Plus, Share2, X } from "lucide-react";
import { type ReactNode, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";

import { downloadCalendar, mapsLinkFor } from "./calendar";
import { datePartsFor, formatTimeFor, langOf, timeRangeFor, useCopy } from "./copy";
import { useLeaveReminder } from "./leave-reminder";
import "./stage.css";
import { TableMark } from "./table-mark";
import type { GuestPageProps, RsvpAnswer } from "./types";
import { VenueMap } from "./venue-map";

/** The hall is only drawn for guests who ask, so nobody else waits for it. */
const TableMap = lazy(() => import("./table-map"));

const TONES: Record<string, "neutral" | "success" | "warning" | "danger"> = { pending: "neutral", yes: "success", maybe: "warning", no: "danger" };

/** Days left, counted up by a rolling number. Computed after mount so server and client agree. */
function DaysToGo({ iso }: { iso: string }) {
  const { c } = useCopy();
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    const ms = new Date(`${iso}T00:00:00`).getTime() - Date.now();
    setDays(Number.isFinite(ms) ? Math.ceil(ms / 86_400_000) : null);
  }, [iso]);
  if (days === null || days < 0) return <p className="stage-big">{c.countdownHere}</p>;
  if (days === 0) return <p className="stage-big">{c.today}</p>;
  const [before, after] = c.daysToGo(days);
  return (
    <p className="stage-count-down">
      {before ? <span>{before} </span> : null}
      <AnimatedNumber value={days} />
      {after ? <span> {after}</span> : null}
    </p>
  );
}

async function shareInvitation(card: Card, text: string) {
  const data = { title: honourees(card).join(" & "), text, url: window.location.href };
  try {
    if (navigator.share) await navigator.share(data);
    else await navigator.clipboard.writeText(window.location.href);
  } catch {
    // the guest closed the share sheet
  }
}

const ANSWERS: { status: RsvpAnswer; icon: typeof Check }[] = [
  { status: "yes", icon: Check },
  { status: "maybe", icon: CircleHelp },
  { status: "no", icon: X },
];

function titleCase(text: string) {
  return text.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

/** What a design that draws its own buttons gets to drive the drawers with. */
export type StageControls = {
  /** Opens the reply sheet. */
  rsvp: () => void;
  /** Opens the details sheet. */
  info: () => void;
  /** The reply button's words for the current answer. */
  cta: string;
  /** The details button's label. */
  moreInfo: string;
  /** The guest's table, once they have one: opens its sheet. */
  table: { open: () => void; label: string; says: string } | null;
};

export type StageProps = GuestPageProps & {
  /** CSS class that sets the `--st-*` colours for this design and look. */
  toneClass: string;
  /**
   * The card artwork. It fills the stage above the floating buttons. A function draws the reply and details
   * buttons into the card itself: the floating bar is left out and the card gets the whole stage.
   */
  children: ReactNode | ((controls: StageControls) => ReactNode);
  /** Extra controls for the info sheet (for example a music switch). */
  infoExtra?: ReactNode;
  /** Controls floating in the corner (for example a music button). */
  corner?: ReactNode;
  /** Who designed the card, named under the contact details. */
  credit?: ReactNode;
};

/**
 * One screen, never scrolled. The preset draws the card; this frame adds the floating
 * "Will you attend?" button and an info drawer. `lite` leaves out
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
  credit,
  answerError,
  latestAnswer,
}: StageProps) {
  const [rsvpOpen, setRsvpOpen] = useState(false);
  /** The reply sheet was opened by the reminder. It stays set while the sheet closes, so its words do not change on the way out. */
  const [leaving, setLeaving] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const seat = party.seatLabel?.trim() ?? "";
  // Someone who can't come has no table to look for.
  const seated = seat !== "" && answer !== "no";
  const place = party.table;
  const asking = leaving && answer === "pending";
  const [headCount, setHeadCount] = useState(party.seats);
  const [changing, setChanging] = useState(false);
  const [savedHead, setSavedHead] = useState<number | null>(null);
  const { locale, c } = useCopy();
  const date = datePartsFor(card.date, locale);
  const second = secondVenue(card);
  const reply = answer === "yes" || answer === "maybe" || answer === "no" ? answer : null;
  const confirmed = reply ? c.confirmed[reply] : null;
  const barRef = useRef<HTMLDivElement>(null);

  useLeaveReminder({
    latestAnswer: lite ? undefined : latestAnswer,
    waiting: answer === "pending" && pending === undefined,
    sheetOpen: rsvpOpen || infoOpen || tableOpen,
    ask: () => {
      setLeaving(true);
      setRsvpOpen(true);
    },
    closeSheets: () => {
      setRsvpOpen(false);
      setInfoOpen(false);
      setTableOpen(false);
    },
  });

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

  const openReply = () => {
    setLeaving(false);
    setRsvpOpen(true);
  };
  const tableSays = `${c.yourTable}: ${seat}`;
  const ownButtons = typeof children === "function";

  return (
    <div className={`stage ${toneClass} ${lite ? "is-lite" : ""} ${ownButtons ? "has-own-buttons" : ""}`} lang={locale} data-leaving={(rsvpOpen && leaving) || undefined}>
      <div className="stage-art">
        {ownButtons ? children({ rsvp: openReply, info: () => setInfoOpen(true), cta: c.cta[reply ?? "pending"], moreInfo: c.moreInfo, table: seated ? { open: () => setTableOpen(true), label: seat, says: tableSays } : null }) : children}
      </div>
      {corner}

      {ownButtons ? null : (
        <div className="stage-bar" hidden={lite} ref={barRef}>
          {seated ? (
            <button type="button" className="stage-more stage-table" aria-label={tableSays} title={tableSays} onClick={() => setTableOpen(true)}>
              <TableMark label={seat} className="size-9" />
            </button>
          ) : null}
          <button type="button" className="stage-cta" onClick={openReply}>
            {c.cta[reply ?? "pending"]}
          </button>
          <button type="button" className="stage-more" aria-label={c.moreInfo} onClick={() => setInfoOpen(true)}>
            <Info className="size-6" aria-hidden />
          </button>
        </div>
      )}

      <Sheet
        open={rsvpOpen}
        onOpenChange={setRsvpOpen}
        title={asking ? c.beforeYouGo : c.willAttend}
        closeLabel={c.close}
        className={`stage-sheet ${toneClass} ${asking ? "is-leaving" : ""}`}
      >
        <div className="stage-sheet-body">
          {asking ? (
            <p className="stage-ask">
              <b lang={langOf(honourees(card).join(""))}>{honourees(card).map((name) => titleCase(tidyText(name))).join(" & ")}</b>{" "}
              {c.wouldLove}
            </p>
          ) : null}
          <p role="status" aria-live="polite" className="sr-only">
            {confirmed ? `${confirmed.title}. ${confirmed.detail}` : ""}
          </p>
          {confirmed ? (
            <div className="stage-confirm">
              <span className="stage-confirm-icon">
                <Check className="size-6" aria-hidden />
              </span>
              <div>
                <p className="stage-confirm-title">
                  {confirmed.title}
                  {answer === "yes" && savedHead !== null ? ` · ${c.confirmedCount(savedHead, party.seats)}` : ""}
                </p>
                <p className="stage-confirm-detail">{confirmed.detail}</p>
              </div>
            </div>
          ) : null}
          {answer === "pending" || changing || pending !== undefined ? (
            <>
              {party.seats > 1 ? (
                <div className="stage-count" role="group" aria-label={c.howMany}>
                  <span className="stage-label">{c.countBefore(party.seats)}</span>
                  <button type="button" className="stage-round" aria-label={c.oneFewer} disabled={headCount <= 1} onClick={() => setHeadCount((n) => Math.max(1, n - 1))}>
                    <Minus className="size-5" aria-hidden />
                  </button>
                  <output key={headCount} aria-live="polite">
                    {headCount}
                  </output>
                  <button type="button" className="stage-round" aria-label={c.oneMore} disabled={headCount >= party.seats} onClick={() => setHeadCount((n) => Math.min(party.seats, n + 1))}>
                    <Plus className="size-5" aria-hidden />
                  </button>
                  <span className="stage-label">{c.countAfter(party.seats)}</span>
                </div>
              ) : null}
              <div className="stage-answers">
                {ANSWERS.map(({ status, icon: Icon }) => (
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
                    {pending === status ? c.saving : <><Icon className="size-5" strokeWidth={1.75} aria-hidden />{c.answer[status]}</>}
                  </button>
                ))}
              </div>
              {asking ? (
                <button type="button" className="stage-later" onClick={() => setRsvpOpen(false)}>
                  {c.notNow}
                </button>
              ) : null}
            </>
          ) : (
            <button type="button" className="stage-action" onClick={() => setChanging(true)}>
              {c.changeAnswer}
            </button>
          )}
          {answerError ? (
            <p className="stage-error" role="alert">
              {c.replyFailed(answerError)}
            </p>
          ) : null}
        </div>
      </Sheet>

      <Sheet open={tableOpen} onOpenChange={setTableOpen} title={c.yourTable} closeLabel={c.close} className={`stage-sheet ${toneClass}`}>
        <div className="stage-sheet-body">
          <header className="stage-seat">
            <TableMark label={seat} className="size-18 shrink-0" />
            <div className="min-w-0">
              <p className="stage-seat-name" lang={langOf(seat)}>
                {seat}
              </p>
              <p className="stage-muted">{[place?.building ?? "", place && place.floors > 1 ? place.floor.name : "", party.seats > 1 ? c.seats(party.seats) : ""].filter(Boolean).join(", ")}</p>
            </div>
          </header>
          {place && tableOpen && !lite ? (
            <Suspense fallback={<div className="stage-hall-wait" />}>
              <TableMap place={place} label={c.mapOf(seat)} />
            </Suspense>
          ) : null}
          <p className="stage-muted text-center">{place?.floor.things.some((thing) => thing.kind === "entrance") ? c.followLine : place?.floor.things.some((thing) => thing.kind === "stairs") ? c.followFromStairs : c.lookForName}</p>
        </div>
      </Sheet>

      <Sheet open={infoOpen} onOpenChange={setInfoOpen} snapPoints={[0.7, 0.95]} title={c.theDetails} closeLabel={c.close} className={`stage-sheet ${toneClass}`}>
        <div className="stage-sheet-body">
          <header className="stage-head">
            <DaysToGo iso={card.date} />
            <Badge tone={TONES[reply ?? "pending"]!}>
              {c.badge[reply ?? "pending"]}
            </Badge>
          </header>

          <Tabs defaultValue="details">
            <TabsList variant="segmented" aria-label={c.theDetails} className="w-full [&_[role=tab]]:flex-1 [&_[role=tab]]:justify-center">
              <Tab value="details">{c.tabs.details}</Tab>
              <Tab value="schedule">{c.tabs.schedule}</Tab>
              <Tab value="contact">{c.tabs.contact}</Tab>
            </TabsList>

            <TabsPanel value="details">
              <div className="stage-tab">
                <section className="stage-block">
                  <p className="stage-label">{c.when}</p>
                  <p className="stage-big">
                    {titleCase(date.weekday)}, <span style={{ whiteSpace: "nowrap" }}>{date.day} {titleCase(date.month)} {date.year}</span>
                  </p>
                  {timeRangeFor(card, locale) ? <p>{timeRangeFor(card, locale)}</p> : null}
                </section>
                <section className="stage-block">
                  {card.venueName.trim() || card.city.trim() ? (
                    <>
                      <p className="stage-label">{c.where}</p>
                      {tidyText(card.venueName) ? <p className="stage-big" lang={langOf(card.venueName)}>{titleCase(tidyText(card.venueName))}</p> : null}
                      {tidyText(card.city) ? <p className="stage-muted">{titleCase(tidyText(card.city))}</p> : null}
                    </>
                  ) : null}
                  {venueDetails(card).map(({ key, value }) => (
                    <p key={key}>
                      <span className="stage-label">{c.venueDetails[key]}</span>
                      <br />
                      {key === "venuePhone" ? <a href={`tel:${value.replace(/\s/g, "")}`}>{value}</a> : value}
                    </p>
                  ))}
                  {!lite && card.venueGeo ? (
                    <VenueMap lat={card.venueGeo.lat} lng={card.venueGeo.lng} label={`${card.venueName}, ${card.city}`} />
                  ) : null}
                  <div className="stage-actions">
                    {mapsLinkFor(card) ? (
                      <a className="stage-action is-primary" href={mapsLinkFor(card)} target="_blank" rel="noopener noreferrer">
                        <MapPin className="size-5" aria-hidden /> {c.openMaps}
                      </a>
                    ) : null}
                    <button type="button" className="stage-action" onClick={() => downloadCalendar(card, [timeRangeFor(card, locale), card.rules].filter(Boolean).join("\n"))}>
                      <CalendarPlus className="size-5" aria-hidden /> {c.addCalendar}
                    </button>
                  </div>
                </section>
                {second ? (
                  <section className="stage-block">
                    <p className="stage-label">{c.secondVenue}</p>
                    {second.name ? <p className="stage-big" lang={langOf(second.name)}>{titleCase(second.name)}</p> : null}
                    {second.city ? <p className="stage-muted">{titleCase(second.city)}</p> : null}
                    {second.time ? <p>{second.time}</p> : null}
                    {second.mapsUrl ? (
                      <div className="stage-actions">
                        <a className="stage-action is-primary" href={second.mapsUrl} target="_blank" rel="noopener noreferrer">
                          <MapPin className="size-5" aria-hidden /> {c.getDirections}
                        </a>
                      </div>
                    ) : null}
                  </section>
                ) : null}
                {party.seatLabel || card.rules || party.rules ? (
                  <section className="stage-block">
                    {party.seatLabel ? (
                      <p>
                        <span className="stage-label">{c.yourTable}</span>
                        <br />
                        {party.seatLabel}
                      </p>
                    ) : null}
                    {seated && place ? (
                      <div className="stage-actions">
                        <button
                          type="button"
                          className="stage-action"
                          onClick={() => {
                            setInfoOpen(false);
                            setTableOpen(true);
                          }}
                        >
                          <MapPin className="size-5" aria-hidden /> {c.seeTable}
                        </button>
                      </div>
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
                    <time>{formatTimeFor(s.time, locale)}</time>
                    <span>{titleCase(s.label)}</span>
                  </li>
                ))}
                {card.timeFrom.trim() ? (
                  <li>
                    <time>{formatTimeFor(card.timeFrom, locale)}</time>
                    <span>{card.venueName.trim() ? c.beginsAt(titleCase(card.venueName)) : c.begins}</span>
                  </li>
                ) : null}
                {card.timeTo.trim() ? (
                  <li>
                    <time>{formatTimeFor(card.timeTo, locale)}</time>
                    <span>{c.ends}</span>
                  </li>
                ) : null}
              </ol>
            </TabsPanel>

            <TabsPanel value="contact">
              <div className="stage-tab">
                <section className="stage-block">
                  <p className="stage-label">{c.questions}</p>
                  <div className="stage-actions">
                    {card.rsvpContacts.map((contact, i) => (
                      <a key={i} className="stage-action is-primary" href={`tel:${contact.phone.replace(/\s/g, "")}`}>
                        <Phone className="size-5" aria-hidden /> {c.call(titleCase(contact.name))}
                      </a>
                    ))}
                  </div>
                </section>
                {lite ? null : (
                  <div className="stage-actions">
                    <button type="button" className="stage-action" onClick={() => void shareInvitation(card, c.shareText(party.displayName))}>
                      <Share2 className="size-5" aria-hidden /> {c.share}
                    </button>
                    {infoExtra}
                  </div>
                )}
                <ArtCredit preset={card.preset} className="mt-6 text-pretty text-label" />
                {credit ? <p className="mt-2 text-pretty text-label">{credit}</p> : null}
              </div>
            </TabsPanel>
          </Tabs>
        </div>
      </Sheet>
    </div>
  );
}
