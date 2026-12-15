import type { Card } from "@invite-me/api/invites/card";
import type { PartyView } from "@invite-me/api/invites/store";
import { computeMeter } from "@invite-me/api/invites/meter";
import { Link } from "@tanstack/react-router";

import { GuestRow, type GuestActions } from "@/components/guest-row";
import { ArrowUpRight, Asterisk, Check } from "lucide-react";

import { InvitationCard } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { Blob, CloudNote } from "@/components/joy-shapes";
import { AvatarGroup } from "@winkfold/avatars";
import { HeartBurst, SixStar, SunBurst } from "trazo-stickers";
import { SAMPLE_PARTY, sampleCard } from "@/presets/sample";

const NOW = Date.now();
const MINUTE = 60_000;

function guest(input: Pick<PartyView, "displayName" | "seats"> & Partial<PartyView>): PartyView {
  return {
    id: input.displayName,
    eventId: "sample",
    invitedAs: "single",
    ageGroup: null,
    gender: null,
    seatLabel: null,
    rules: null,
    locale: "en",
    shared: true,
    opens: 0,
    firstOpenedAt: null,
    lastOpenedAt: null,
    rsvp: "pending",
    confirmedSeats: 0,
    revoked: false,
    status: "shared",
    guestPath: "",
    createdAt: NOW,
    ...input,
  };
}

/** Sample guests for the picture of the list. Names are invented; nothing here is real data. */
const SAMPLE_GUESTS: PartyView[] = [
  guest({ displayName: "Silva Family", invitedAs: "group", ageGroup: "family", seats: 4, seatLabel: "Hall B, table 4", rules: "Please arrive by 9.00 AM", opens: 2, lastOpenedAt: NOW - 25 * MINUTE, rsvp: "yes", confirmedSeats: 3 }),
  guest({ displayName: "Nimal & Dilani Perera", invitedAs: "couple", ageGroup: "adult", seats: 2, opens: 1, lastOpenedAt: NOW - 3 * 60 * MINUTE }),
  guest({ displayName: "Aunty Kumari", invitedAs: "single", ageGroup: "elder", seats: 1, rsvp: "no", opens: 1, lastOpenedAt: NOW - 26 * 60 * MINUTE }),
  guest({ displayName: "Mahesh Fernando", invitedAs: "single", ageGroup: "teen", seats: 1, shared: false }),
];
const METER = computeMeter(SAMPLE_GUESTS);
const CONFIRMED_PERCENT = METER.allottedSeats ? Math.round((100 * METER.confirmedSeats) / METER.allottedSeats) : 0;

const GUEST_CARD = sampleCard("sanni-tiles");
const PRINT_CARD = sampleCard("ceylon-block-print");

const noop = () => undefined;
/** The guest rows are a picture here: `inert` stops every control, so these handlers can never run. */
const INERT_ACTIONS: GuestActions = { copy: noop, share: noop, whatsapp: noop, showLink: noop, print: noop, revoke: noop };

/** One content column for every landing section; colour bands behind it run edge to edge. */
export const WRAP = "mx-auto w-full max-w-(--content-max) px-(--gutter)";
const SECTION = `${WRAP} py-16 md:py-24`;
/** Display type: heavy high-contrast serif, tracked tight. */
const DISPLAY = "font-ceremony tracking-[-0.03em] text-balance leading-[0.98]";

/** An outlined pill with a round arrow beside it, the landing's one call-to-action shape. */
export function PillAction({ children, to, search, href, tone = "ink" }: { children: string; to?: "/login"; search?: { next: string }; href?: string; tone?: "ink" | "cream" }) {
  const ring =
    tone === "cream"
      ? "border-on-tomato text-on-tomato group-hover:bg-on-tomato group-hover:text-text group-focus-visible:bg-on-tomato group-focus-visible:text-text"
      : "border-text text-text group-hover:bg-text group-hover:text-background group-focus-visible:bg-text group-focus-visible:text-background";
  const motion = "transition-colors duration-(--duration-base) ease-(--ease-out)";
  const pill = `inline-flex h-11 items-center rounded-full border-[1.5px] px-6 font-label text-label font-medium uppercase tracking-wide ${motion} ${ring}`;
  const round = `grid size-11 place-items-center overflow-hidden rounded-full border-[1.5px] ${motion} ${ring}`;
  const inner = (
    <>
      <span className={pill}>{children}</span>
      <span aria-hidden className={round}>
        <ArrowUpRight className="size-5 transition-transform duration-(--duration-base) ease-(--ease-out) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" strokeWidth={2} />
      </span>
    </>
  );
  return to ? (
    <Link to={to} search={search} className="group inline-flex items-center gap-1.5 rounded-full outline-offset-4">
      {inner}
    </Link>
  ) : (
    <a href={href} className="group inline-flex items-center gap-1.5 rounded-full outline-offset-4">
      {inner}
    </a>
  );
}

const TICKER = ["A private link per family", "Live RSVP count", "English and Sinhala", "Print or save a PDF", "Guests need no app", "Seats and table on every link"];

/** The tomato band under the hero: one line of facts, repeating. Reduced motion parks it. */
export function Ticker() {
  const line = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {TICKER.map((t) => (
        <li key={t} className="flex items-center">
          <span className="px-5">{t}</span>
          <Asterisk className="size-4" strokeWidth={2.25} aria-hidden />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden bg-tomato py-3 font-label text-label uppercase tracking-wide whitespace-nowrap text-on-tomato">
      <div className="flex w-max motion-safe:animate-[marquee_40s_linear_infinite]">
        {line(false)}
        {line(true)}
      </div>
    </div>
  );
}

type Design = { id: string; name: string; blurb: string; card: Card };
const BLOB_FOR: { shape: "circle" | "cloud" | "pear" | "bean"; className: string }[] = [
  { shape: "circle", className: "text-lilac" },
  { shape: "cloud", className: "text-sky" },
  { shape: "circle", className: "text-coral" },
  { shape: "pear", className: "text-plum" },
];

/** The four designs, each posed on its own colour blob. */
export function DesignGallery({ designs }: { designs: Design[] }) {
  return (
    <section id="designs" aria-labelledby="designs-title" className={`${SECTION} scroll-mt-24`}>
      <h2 id="designs-title" className={`mx-auto max-w-[16ch] text-center text-[2.75rem] text-text md:text-[4.5rem] ${DISPLAY}`}>
        A design for every kind of joy.
      </h2>
      <ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-14 lg:grid-cols-4 lg:gap-x-8">
        {designs.map(({ id, name, blurb, card }, i) => {
          const b = BLOB_FOR[i % BLOB_FOR.length]!;
          return (
            <li key={id} className="grid justify-items-center gap-4 text-center">
              <div className="relative grid h-64 w-full place-items-center">
                <Blob shape={b.shape} className={`absolute inset-x-2 top-4 h-56 w-[calc(100%-1rem)] ${b.className}`} />
                <InvitationThumb card={card} size="lg" className="relative w-28 shadow-overlay ring-0 sm:w-36" />
              </div>
              <div className="grid gap-1">
                <h3 className="font-label text-label font-medium uppercase tracking-wide text-text">{name}</h3>
                <p className="max-w-[28ch] text-pretty text-label text-text-muted">{blurb}</p>
              </div>
              <PillAction to="/login" search={{ next: `/invitations/new?preset=${id}` }}>
                Use this design
              </PillAction>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const MOMENTS = [
  { title: "Make it yours", text: "Pick a design, then set the names, date, venue and wording. Changes save as you type." },
  { title: "Add each family", text: "Every guest gets a private link. Only someone holding it can open their invitation." },
  { title: "Follow the replies", text: "See who has opened the link, who is coming and how many seats are confirmed." },
  { title: "Print for the elders", text: "A6 card, A5 invitation or A4 poster, as a PDF, with crop marks when the printer asks." },
];

/** A lilac band: four white cards, each standing on a violet shelf. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="bg-lilac">
      <div className={SECTION}>
        <h2 id="how-title" className={`mx-auto max-w-[18ch] text-center text-[2.75rem] text-text md:text-[4.5rem] ${DISPLAY}`}>
          Every family, one link of its own.
        </h2>
        <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MOMENTS.map((m) => (
            <li key={m.title} className="grid content-start gap-4 rounded-xl bg-surface-raised p-6 text-text shadow-[0_6px_0_0_var(--primary)]">
              <h3 className="text-title font-semibold">{m.title}</h3>
              <p className="text-pretty text-label text-text-muted">{m.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const GUEST_POINTS = ["A personal greeting, such as Silva Family", "Seats and table, so nobody has to ask", "A map to the venue", "Yes, maybe or no, with the number coming"];

/** A guest's view of the invitation, in a phone, on a sun-yellow field. The preview is the real card. */
export function GuestExperience() {
  return (
    <section id="guests" aria-labelledby="guest-title" className="bg-sun text-text">
      <div className={`${SECTION} grid items-center gap-12 lg:grid-cols-2`}>
        <div className="grid gap-6">
          <h2 id="guest-title" className={`text-[2.75rem] md:text-[4.5rem] ${DISPLAY}`}>
            What your guests see.
          </h2>
          <p className="max-w-[48ch] text-pretty text-lead">
            Each guest opens their own page. It greets them by name, shows their seats, places the venue on a map and asks for an RSVP in one tap.
          </p>
          <ul className="grid gap-2 text-body">
            {GUEST_POINTS.map((point) => (
              <li key={point} className="flex gap-3">
                <Check className="mt-1 size-5 shrink-0" strokeWidth={2.5} aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative min-h-[26rem] lg:min-h-[36rem]">
          <div className="absolute left-1/2 top-1/2 w-[19rem] -translate-x-1/2 -translate-y-1/2 rotate-3 shadow-overlay transition-transform duration-(--duration-slow) ease-(--ease-out) hover:rotate-1 motion-reduce:transition-none lg:w-[24rem] lg:translate-x-[-45%]">
            <InvitationCard card={GUEST_CARD} party={SAMPLE_PARTY} label="Guest's view of the invitation" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** The real guest rows, frozen, ringed by cloud notes. The headline and bar come from the host's own meter counts. */
export function GuestListSample() {
  return (
    <section aria-labelledby="manage-title" className={SECTION}>
      <h2 id="manage-title" className={`mx-auto max-w-[18ch] text-center text-[2.75rem] text-text md:text-[4.5rem] ${DISPLAY}`}>
        Know who is coming, without asking.
      </h2>
      <p className="mx-auto mt-5 max-w-[52ch] text-pretty text-center text-lead text-text-muted">
        The guest list shows where each family stands: opened, awaiting a reply, confirmed or declined. It updates on its own as replies arrive.
      </p>
      <div className="relative mx-auto mt-14 max-w-2xl">
        <CloudNote className="absolute -left-40 top-2 hidden lg:grid">Opened 25 min ago</CloudNote>
        <CloudNote className="absolute -right-40 top-16 hidden lg:grid">Seats and table, so nobody asks</CloudNote>
        <CloudNote className="absolute -left-44 bottom-10 hidden lg:grid">Yes, maybe or no</CloudNote>
        <CloudNote className="absolute -right-36 -bottom-4 hidden lg:grid">Updates on its own</CloudNote>
        <div className="grid gap-5 rounded-xl border border-border bg-surface-raised p-5 shadow-[0_6px_0_0_var(--lilac)] sm:p-8">
          <div className="grid gap-2">
            <p className="text-title">
              <span className="font-ceremony text-[3.25rem] leading-none">{METER.confirmedSeats}</span> <span className="text-text-muted">of</span>{" "}
              <span className="font-ceremony text-heading">{METER.allottedSeats}</span> {METER.allottedSeats === 1 ? "seat" : "seats"} confirmed
            </p>
            <div aria-hidden className="h-3 overflow-hidden rounded-full bg-sunken">
              <div className="h-full rounded-full bg-success" style={{ width: `${CONFIRMED_PERCENT}%` }} />
            </div>
            <p className="text-label text-text-muted tabular-nums">
              {METER.maybe} maybe · {METER.no} declined · {METER.notOpened} not opened yet
            </p>
          </div>
          <ul inert className="divide-y divide-border rounded-lg border border-border bg-surface px-1">
            {SAMPLE_GUESTS.map((party) => (
              <GuestRow key={party.id} party={party} actions={INERT_ACTIONS} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const STATS = [
  { n: "4", word: "designs", text: "Each with its own artwork and wording. Pick one, change every word.", band: "bg-sun", Mark: SixStar, color: "var(--tomato)" },
  { n: "1", word: "link per family", text: "Nobody sees anyone else's page, and a turned-off link stops working at once.", band: "bg-lilac", Mark: HeartBurst, color: "var(--tomato)" },
  { n: "2", word: "languages", text: "English and Sinhala from day one, tested at every screen size.", band: "bg-coral", Mark: SunBurst, color: "var(--sun)" },
];

/** Three full-width colour bands: one huge numeral, what it counts, a crayon sticker. */
export function StatBlocks() {
  return (
    <section aria-label="At a glance">
      {STATS.map((s) => (
        <div key={s.n} className={`${s.band} overflow-hidden text-text`}>
          <div className={`${WRAP} grid items-center gap-4 py-10 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-14 md:py-14`}>
            <span className="font-ceremony text-[7.5rem] leading-[0.8] tracking-[-0.04em] md:text-[12rem]">{s.n}</span>
            <div className="grid gap-3">
              <h3 className="font-ceremony text-[2.25rem] leading-none tracking-[-0.02em] md:text-[3.5rem]">{s.word}</h3>
              <p className="max-w-[36ch] text-pretty text-lead">{s.text}</p>
            </div>
            <s.Mark size={150} color={s.color} rotate={-8} className="hidden md:block" aria-hidden />
          </div>
        </div>
      ))}
    </section>
  );
}

const PRINT_POINTS = ["A6 card, A5 invitation or A4 poster", "Portrait or landscape", "Save as PDF for a print shop", "Crop marks and bleed when the printer asks for them"];

/** The three papers the host can print on, drawn to scale against the A4 height. */
const PAPERS = [
  { label: "A6 card", w: 105, h: 148 },
  { label: "A5 invitation", w: 148, h: 210 },
  { label: "A4 poster", w: 210, h: 297 },
] as const;
/** The tallest paper (A4) is this tall; the others scale from it. Capped so the row fits a phone. */
const PAPER_HEIGHT = "min(280px, 34cqw)";

/** The same card at each paper size, bottom-aligned, with the real print artwork. */
export function PrintingSample() {
  return (
    <section aria-labelledby="print-title" className={`${SECTION} grid items-center gap-12 lg:grid-cols-2`}>
      <div className="grid gap-6">
        <h2 id="print-title" className={`text-[2.75rem] text-text md:text-[4.5rem] ${DISPLAY}`}>
          Print at home or send to a printer.
        </h2>
        <ul className="grid gap-2 text-body">
          {PRINT_POINTS.map((point) => (
            <li key={point} className="flex gap-3">
              <Check className="mt-1 size-5 shrink-0 text-success" strokeWidth={2.5} aria-hidden />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative grid min-w-0 place-items-center rounded-xl bg-sunken p-6 sm:p-10">
        <div className="@container w-full">
          <div className="flex items-end justify-center gap-[4cqw]">
          {PAPERS.map((paper) => (
            <figure key={paper.label} className="flex flex-col items-center justify-end gap-3" style={{ height: PAPER_HEIGHT }}>
              <div style={{ width: `calc(${PAPER_HEIGHT} * ${paper.w / 297})` }}>
                <InvitationCard card={PRINT_CARD} mode="print" aspect={paper.w / paper.h} label={`${paper.label}, print preview`} />
              </div>
              <figcaption className="whitespace-nowrap font-label text-caption uppercase tracking-wide text-text-muted">{paper.label}</figcaption>
            </figure>
          ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** One closing action on a full-width tomato band, after the last picture. */
export function StartBand() {
  return (
    <section aria-labelledby="start-title" className="relative overflow-hidden bg-tomato text-on-tomato">
      <Blob shape="cloud" className="absolute -right-16 -top-10 hidden h-72 w-72 text-coral md:block" />
      <div className={`${WRAP} relative grid gap-8 py-20 md:py-28`}>
        <AvatarGroup names={["Silva family", "Perera family", "Aunty Nimala", "Kasun & Dilini", "Ravindu", "Fernando family"]} variant="doodles" size={48} max={6} />
        <h2 id="start-title" className={`max-w-[14ch] text-[3.25rem] md:text-[6.5rem] ${DISPLAY}`}>
          Your first invitation takes a few minutes.
        </h2>
        <p className="max-w-[40ch] text-pretty text-lead text-on-tomato/90">Sign in, choose a design and add your first family.</p>
        <div>
          <PillAction to="/login" search={{ next: "/invitations/new" }} tone="cream">
            Start an invitation
          </PillAction>
        </div>
      </div>
    </section>
  );
}

/** The site's footer: the product name, who built it and where the code is. */
export function SiteFooter() {
  return (
    <footer className="bg-background text-text-muted">
      <div className={`${WRAP} flex flex-wrap items-center gap-x-3 gap-y-2 py-6 text-label`}>
        <span className="font-ceremony text-title text-text">Invite Me</span>
        <span aria-hidden>·</span>
        <span>Built by Tenu22</span>
        <span aria-hidden>·</span>
        <a className="rounded-sm text-primary underline underline-offset-4" href="https://github.com/Tenuka22/invite-me" target="_blank" rel="noreferrer">
          Source code
        </a>
      </div>
    </footer>
  );
}
