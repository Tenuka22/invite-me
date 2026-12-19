import type { Card } from "@invite-me/api/invites/card";
import type { PartyView } from "@invite-me/api/invites/store";
import { computeMeter } from "@invite-me/api/invites/meter";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { GuestRow, type GuestActions } from "@/components/guest-row";
import { ArrowUpRight, Check } from "lucide-react";

import { InvitationCard } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { AvatarGroup } from "@winkfold/avatars";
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


/** One content column for every landing section; colour panels behind it are inset and rounded. */
export const WRAP = "mx-auto w-full max-w-(--content-max) px-(--gutter)";
const SECTION = `${WRAP} py-16 md:py-24`;
/** A big rounded panel inset from the viewport edge, the page's main way to carry colour. */
export const PANEL = "mx-3 overflow-hidden rounded-[2rem] md:mx-4 md:rounded-[2.5rem]";
/** Display type: heavy rounded grotesk, tracked tight. */
export const DISPLAY = "font-ceremony tracking-[-0.035em] text-balance leading-[0.98]";

/** A decorative photograph that fills its parent. Sources and licences are in public/garden/CREDITS.txt. */
export function Photo({ name, className }: { name: string; className?: string }) {
  return <img src={`/garden/${name}.webp`} alt="" loading="lazy" decoding="async" className={`size-full object-cover ${className ?? ""}`} />;
}

/** The call-to-action shape: a pill with a round arrow at its end. "light" is for photographs and dark panels. */
export function PillAction({ children, to, search, href, tone = "ink" }: { children: string; to?: "/login"; search?: { next: string }; href?: string; tone?: "ink" | "light" | "cream" }) {
  const light = tone !== "ink";
  const pill = `group inline-flex h-12 items-center gap-3 rounded-full pl-6 pr-2 font-label text-label font-semibold no-underline transition-colors duration-(--duration-base) ease-(--ease-out) ${light ? "bg-white text-[#071b09] hover:bg-mint" : "bg-primary text-primary-foreground hover:bg-primary-hover"}`;
  const dot = `grid size-8 place-items-center rounded-full ${light ? "bg-[#071b09] text-white" : "bg-primary-foreground text-primary"}`;
  const inner = (
    <>
      {children}
      <span aria-hidden className={dot}>
        <ArrowUpRight className="size-4 transition-transform duration-(--duration-base) ease-(--ease-out) group-hover:translate-x-px group-hover:-translate-y-px motion-reduce:transition-none" strokeWidth={2.25} />
      </span>
    </>
  );
  return to ? (
    <Link to={to} search={search} className={pill}>
      {inner}
    </Link>
  ) : (
    <a href={href} className={pill}>
      {inner}
    </a>
  );
}

/** A small outlined chip, as in the editorial look: names a topic without shouting. */
export function Chip({ children, className }: { children: string; className?: string }) {
  return <span className={`inline-block rounded-full border border-border-strong/40 bg-surface px-3.5 py-1.5 text-label font-medium text-text ${className ?? ""}`}>{children}</span>;
}

const TOPICS = ["Private links", "Live RSVP count", "English and Sinhala", "Print and PDF", "Seats and tables", "No app for guests"];

/** After the hero: topic chips on the left, one big statement on the right, then a row of soft feature cards and two photographs. */
export function Intro() {
  return (
    <section aria-labelledby="intro-title" className={SECTION}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-16">
        <div className="grid content-start gap-5">
          <p className="text-label font-semibold text-text">Why Invite Me</p>
          <ul className="flex flex-wrap gap-2" aria-label="Topics">
            {TOPICS.map((t) => (
              <li key={t}>
                <Chip>{t}</Chip>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid justify-items-start gap-6">
          <h2 id="intro-title" className={`text-[2rem] sm:text-[2.75rem] lg:text-[3.25rem] ${DISPLAY}`}>
            Wedding invitations that know who opened them, who is coming and where they sit.
          </h2>
          <p className="max-w-[58ch] text-pretty text-lead text-text-muted">
            Make one design your own, add each family as a guest and send them a link only they can open. Replies come back to you in one list that updates on its own.
          </p>
          <PillAction href="#designs">Meet the designs</PillAction>
        </div>
      </div>

      <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FeatureCard big="1 link" title="For every family" text="Nobody sees anyone else's page, and a turned-off link stops working at once." href="#guests" />
        <li className="min-h-56 overflow-hidden rounded-lg sm:min-h-64">
          <Photo name="coneflower-bee" />
        </li>
        <FeatureCard big="Live" title="Replies as they land" text="See who has opened the link, who is coming and how many seats are confirmed." href="#manage" />
        <li className="min-h-56 overflow-hidden rounded-lg sm:min-h-64">
          <Photo name="butterfly" className="object-[50%_30%]" />
        </li>
      </ul>
    </section>
  );
}

function FeatureCard({ big, title, text, href }: { big: string; title: string; text: string; href: string }) {
  return (
    <li className="relative grid min-h-56 content-between gap-6 rounded-lg bg-sunken p-5 sm:min-h-64">
      <a href={href} aria-label={title} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-primary text-primary-foreground transition-colors duration-(--duration-fast) hover:bg-primary-hover">
        <ArrowUpRight className="size-4" strokeWidth={2.25} aria-hidden />
      </a>
      <p className="font-ceremony text-[2.5rem] leading-none tracking-[-0.035em]">{big}</p>
      <div className="grid gap-1.5">
        <h3 className="text-title font-semibold">{title}</h3>
        <p className="text-pretty text-label text-text-muted">{text}</p>
      </div>
    </li>
  );
}

type Design = { id: string; name: string; blurb: string; card: Card };

/** The four designs, each on a soft mint tile inside one big pale-green panel. */
export function DesignGallery({ designs }: { designs: Design[] }) {
  return (
    <section id="designs" aria-labelledby="designs-title" className={`${PANEL} scroll-mt-24 bg-mist`}>
      <div className={SECTION}>
        <div className="mx-auto grid max-w-3xl justify-items-center gap-4 text-center">
          <Chip>Four designs</Chip>
          <h2 id="designs-title" className={`text-[2.5rem] md:text-[4.25rem] ${DISPLAY}`}>
            A design for every kind of joy.
          </h2>
          <p className="max-w-[48ch] text-pretty text-lead text-text-muted">Each has its own artwork and wording. Pick one, then change every word.</p>
        </div>
        <ul className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {designs.map(({ id, name, blurb, card }) => (
            <li key={id} className="grid content-between justify-items-center gap-5 rounded-lg bg-surface p-4 pb-5 text-center">
              <div className="grid w-full place-items-center rounded-md bg-mint/40 py-8">
                <InvitationThumb card={card} size="lg" className="w-32 shadow-overlay ring-0" />
              </div>
              <div className="grid gap-1">
                <h3 className="text-title font-semibold">{name}</h3>
                <p className="mx-auto max-w-[28ch] text-pretty text-label text-text-muted">{blurb}</p>
              </div>
              <PillAction to="/login" search={{ next: `/invitations/new?preset=${id}` }}>
                Use this design
              </PillAction>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const MOMENTS = [
  { title: "Make it yours", text: "Pick a design, then set the names, date, venue and wording. Changes save as you type." },
  { title: "Add each family", text: "Every guest gets a private link. Only someone holding it can open their invitation." },
  { title: "Follow the replies", text: "See who has opened the link, who is coming and how many seats are confirmed." },
  { title: "Print for the elders", text: "A6 card, A5 invitation or A4 poster, as a PDF, with crop marks when the printer asks." },
];
const MOMENT_PHOTO = ["meadow-hero", "coneflower-bee", "meadow-two", "butterfly"] as const;

/** A list of the four steps. The open one turns mint and its photograph shows on the right. */
export function HowItWorks() {
  const [open, setOpen] = useState(0);
  return (
    <section aria-labelledby="how-title" className={SECTION}>
      <div className="mx-auto grid max-w-3xl justify-items-center gap-4 text-center">
        <Chip>How it works</Chip>
        <h2 id="how-title" className={`text-[2.5rem] md:text-[4.25rem] ${DISPLAY}`}>
          Everything a wedding list needs.
        </h2>
      </div>
      <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
        <ol className="grid content-start">
          {MOMENTS.map((m, i) => {
            const on = open === i;
            return (
              <li key={m.title} className="border-t border-border first:border-t-0">
                <button
                  type="button"
                  aria-expanded={on}
                  onClick={() => setOpen(i)}
                  onMouseEnter={() => setOpen(i)}
                  className={`flex w-full items-start justify-between gap-4 rounded-lg px-5 py-5 text-left transition-colors duration-(--duration-base) ease-(--ease-out) ${on ? "bg-mint text-[#071b09]" : "hover:bg-sunken"}`}
                >
                  <span className="grid gap-1.5">
                    <span className="font-ceremony text-[1.75rem] leading-tight tracking-[-0.03em] md:text-[2.25rem]">{m.title}</span>
                    <span className={`max-w-[44ch] text-pretty text-label ${on ? "text-[#1f3a22]" : "text-text-muted"}`}>{m.text}</span>
                  </span>
                  <ArrowUpRight className={`mt-2 size-6 shrink-0 transition-transform duration-(--duration-base) ${on ? "rotate-0" : "rotate-45"}`} strokeWidth={2} aria-hidden />
                </button>
              </li>
            );
          })}
        </ol>
        <div className="relative min-h-72 overflow-hidden rounded-lg bg-sunken max-lg:order-first lg:min-h-[26rem]">
          <Photo key={open} name={MOMENT_PHOTO[open]!} />
        </div>
      </div>
    </section>
  );
}

const GUEST_POINTS = ["A personal greeting, such as Silva Family", "Seats and table, so nobody has to ask", "A map to the venue", "Yes, maybe or no, with the number coming"];

/** A guest's view of the invitation on a dark forest panel. The preview is the real card. */
export function GuestExperience() {
  return (
    <section id="guests" aria-labelledby="guest-title" className={`${PANEL} scroll-mt-24 bg-forest text-text`}>
      <div className={`${SECTION} grid items-center gap-12 lg:grid-cols-2`}>
        <div className="grid justify-items-start gap-6">
          <Chip className="border-white/30 bg-transparent text-on-forest">For your guests</Chip>
          <h2 id="guest-title" className={`text-[2.5rem] md:text-[4.25rem] ${DISPLAY}`}>
            What your guests see.
          </h2>
          <p className="max-w-[48ch] text-pretty text-lead text-text-muted">
            Each guest opens their own page. It greets them by name, shows their seats, places the venue on a map and asks for an RSVP in one tap.
          </p>
          <ul className="grid gap-2.5 text-body">
            {GUEST_POINTS.map((point) => (
              <li key={point} className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-mint text-[#071b09]">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative grid min-h-[30rem] place-items-center overflow-hidden rounded-lg py-10 lg:min-h-[42rem]">
          <div className="absolute inset-0 opacity-50">
            <Photo name="meadow-two" />
          </div>
          <div className="relative w-[16rem] rotate-3 shadow-overlay transition-transform duration-(--duration-slow) ease-(--ease-out) hover:rotate-1 motion-reduce:transition-none lg:w-[20rem]">
            <InvitationCard card={GUEST_CARD} party={SAMPLE_PARTY} label="Guest's view of the invitation" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** A small floating note beside the sample list. */
function Note({ children, className }: { children: string; className: string }) {
  return <p className={`absolute hidden rounded-full bg-mint px-4 py-2 text-label font-semibold text-[#071b09] shadow-overlay lg:block ${className}`}>{children}</p>;
}

/** The real guest rows, frozen. The headline and bar come from the host's own meter counts. */
export function GuestListSample() {
  return (
    <section id="manage" aria-labelledby="manage-title" className={`${SECTION} scroll-mt-24`}>
      <div className="mx-auto grid max-w-3xl justify-items-center gap-4 text-center">
        <Chip>The guest list</Chip>
        <h2 id="manage-title" className={`text-[2.5rem] md:text-[4.25rem] ${DISPLAY}`}>
          Know who is coming, without asking.
        </h2>
        <p className="max-w-[52ch] text-pretty text-lead text-text-muted">
          The list shows where each family stands: opened, awaiting a reply, confirmed or declined. It updates on its own as replies arrive.
        </p>
      </div>
      <div className="relative mx-auto mt-12 max-w-2xl">
        <Note className="-left-44 top-4">Opened 25 min ago</Note>
        <Note className="-right-44 top-24">Seats and table on every link</Note>
        <Note className="-left-40 bottom-16">Yes, maybe or no</Note>
        <div className="grid gap-5 rounded-lg bg-sunken p-4 sm:p-6">
          <div className="grid gap-2 rounded-md bg-surface p-5">
            <p className="text-title">
              <span className="font-ceremony text-[3.25rem] leading-none">{METER.confirmedSeats}</span> <span className="text-text-muted">of</span>{" "}
              <span className="font-ceremony text-heading">{METER.allottedSeats}</span> {METER.allottedSeats === 1 ? "seat" : "seats"} confirmed
            </p>
            <div aria-hidden className="h-3 overflow-hidden rounded-full bg-sunken">
              <div className="h-full rounded-full bg-leaf" style={{ width: `${CONFIRMED_PERCENT}%` }} />
            </div>
            <p className="text-label text-text-muted tabular-nums">
              {METER.maybe} maybe · {METER.no} declined · {METER.notOpened} not opened yet
            </p>
          </div>
          <ul inert className="divide-y divide-border rounded-md bg-surface px-1">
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
  { n: "4", word: "designs", text: "Each with its own artwork and wording. Pick one, change every word.", tone: "bg-mint" },
  { n: "1", word: "link per family", text: "Nobody sees anyone else's page, and a turned-off link stops working at once.", tone: "bg-forest" },
  { n: "2", word: "languages", text: "English and Sinhala from day one, tested at every screen size.", tone: "bg-gold" },
];

/** Three rounded colour cards: one huge numeral, what it counts. */
export function StatBlocks() {
  return (
    <section aria-label="At a glance" className={`${WRAP} grid gap-4 pb-16 md:grid-cols-3 md:pb-24`}>
      {STATS.map((s) => (
        <div key={s.n} className={`${s.tone} grid min-h-72 content-between gap-8 overflow-hidden rounded-xl p-6 text-text md:p-8`}>
          <span className="font-ceremony text-[7.5rem] leading-[0.8] tracking-[-0.05em] md:text-[9rem]">{s.n}</span>
          <div className="grid gap-2">
            <h3 className="font-ceremony text-[2rem] leading-none tracking-[-0.03em]">{s.word}</h3>
            <p className="max-w-[32ch] text-pretty text-label text-text-muted">{s.text}</p>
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
      <div className="grid justify-items-start gap-6">
        <Chip>Print and PDF</Chip>
        <h2 id="print-title" className={`text-[2.5rem] text-text md:text-[4.25rem] ${DISPLAY}`}>
          Print at home or send to a printer.
        </h2>
        <ul className="grid gap-2.5 text-body">
          {PRINT_POINTS.map((point) => (
            <li key={point} className="flex gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-mint text-[#071b09]">
                <Check className="size-3.5" strokeWidth={3} aria-hidden />
              </span>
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
                <figcaption className="whitespace-nowrap font-label text-caption text-text-muted">{paper.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** One closing action over a photograph, after the last picture. */
export function StartBand() {
  return (
    <section aria-labelledby="start-title" className={`${PANEL} relative isolate text-white`}>
      <div className="absolute inset-0 -z-10">
        <Photo name="meadow-two" className="object-[50%_70%]" />
        <div className="absolute inset-0 bg-[#071b09]/55" />
      </div>
      <div className={`${WRAP} relative grid justify-items-center gap-7 py-24 text-center md:py-36`}>
        <AvatarGroup names={["Silva family", "Perera family", "Aunty Nimala", "Kasun & Dilini", "Ravindu", "Fernando family"]} variant="doodles" size={48} max={6} />
        <h2 id="start-title" className={`max-w-[16ch] text-[3rem] md:text-[6rem] [text-shadow:0_2px_24px_rgb(0_0_0/0.3)] ${DISPLAY}`}>
          Your first invitation takes a few minutes.
        </h2>
        <p className="max-w-[40ch] text-pretty text-lead text-white/90">Sign in, choose a design and add your first family.</p>
        <PillAction to="/login" search={{ next: "/invitations/new" }} tone="light">
          Start an invitation
        </PillAction>
      </div>
    </section>
  );
}

/** The site's footer: the wordmark large, who built it and where the code is. */
export function SiteFooter() {
  return (
    <footer className="text-text">
      <div className={`${WRAP} grid gap-10 pb-8 pt-16 md:grid-cols-[1fr_auto]`}>
        <div className="grid content-start gap-3">
          <span className="font-ceremony text-[3rem] leading-none tracking-[-0.04em] md:text-[5rem]">Invite Me</span>
          <p className="max-w-[36ch] text-label text-text-muted">Private wedding invitations, one link for every family.</p>
        </div>
        <nav aria-label="Footer" className="grid content-start gap-2 text-label">
          <p className="font-semibold">Product</p>
          <a className="text-text-muted hover:text-text" href="#designs">Designs</a>
          <a className="text-text-muted hover:text-text" href="#guests">Guest page</a>
          <a className="text-text-muted hover:text-text" href="#manage">Guest list</a>
        </nav>
      </div>
      <div className={`${WRAP} flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border py-6 text-label text-text-muted`}>
        <span>Built by Tenu22</span>
        <span aria-hidden>·</span>
        <a className="rounded-sm text-text underline underline-offset-4" href="https://github.com/Tenuka22/invite-me" target="_blank" rel="noreferrer">
          Source code
        </a>
        <span aria-hidden>·</span>
        <span>Photographs: Wikimedia Commons, CC0</span>
      </div>
    </footer>
  );
}
