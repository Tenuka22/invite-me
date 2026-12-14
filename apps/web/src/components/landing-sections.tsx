import type { PartyView } from "@invite-me/api/invites/store";
import { computeMeter } from "@invite-me/api/invites/meter";
import { Link } from "@tanstack/react-router";

import { GuestRow, type GuestActions } from "@/components/guest-row";
import { InvitationCard } from "@/components/invitation-card";
import { PeopleGroup } from "@/components/person-avatar";
import { buttonStyles } from "@invite-me/ui/components";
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

/**
 * Every picture section shares one 12-column grid from `lg` up: text takes five columns, the picture
 * six, with one empty column between. Sections alternate which side the picture sits on. Below `lg`
 * they stack, text first.
 */
const SPREAD = "grid items-center gap-10 lg:grid-cols-12 lg:gap-x-12";
const TEXT_LEFT = "grid gap-5 lg:col-span-5 lg:col-start-1 lg:row-start-1";
const PICTURE_RIGHT = "lg:col-span-6 lg:col-start-7 lg:row-start-1";
/** The one surface every picture sits on. Pictures set their own column span; the surface does not. */
const STAGE = "grid min-w-0 place-items-center rounded-xl border border-border bg-surface-raised p-4 sm:p-6";

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="border-b border-border pb-3 text-title font-ceremony text-text">
      {children}
    </h2>
  );
}

const STEPS = [
  { title: "Make it yours", text: "Pick one of four designs, then set the names, date, venue and wording. Changes save as you type." },
  { title: "Add each family", text: "Every guest gets a private link. Only someone with that link can open their invitation." },
  { title: "Follow the replies", text: "See who has opened the link, who is coming and how many seats are confirmed." },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="grid gap-6">
      <h2 id="how-title" className="text-title font-ceremony text-text">
        How it works
      </h2>
      <ol className="grid gap-6 md:grid-cols-3 md:gap-8">
        {STEPS.map((step, i) => (
          <li key={step.title} className="grid content-start gap-2 border-t border-border pt-4">
            <span className="text-label tabular-nums text-text-muted">0{i + 1}</span>
            <h3 className="text-label font-medium">{step.title}</h3>
            <p className="max-w-[65ch] text-pretty text-body text-text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const GUEST_POINTS = ["A personal greeting, such as Silva Family", "Seats and table, so nobody has to ask", "A map to the venue", "Yes, maybe or no, with the number coming"];

/** A guest's view of the invitation, in a phone, beside what it holds. The preview is the real card. */
export function GuestExperience() {
  return (
    <section aria-labelledby="guest-title" className={SPREAD}>
      <div className={TEXT_LEFT}>
        <SectionTitle id="guest-title">What your guests see</SectionTitle>
        <p className="max-w-[65ch] text-pretty text-body text-text-muted">
          Each guest opens their own page. It greets them by name, shows their seats, places the venue on a map and asks for an RSVP in one tap.
        </p>
        <ul className="grid gap-2 text-body">
          {GUEST_POINTS.map((point) => (
            <li key={point} className="flex gap-3">
              <span aria-hidden className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-primary" />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className={`${STAGE} ${PICTURE_RIGHT}`}>
        <div className="w-[18rem] rounded-[2.25rem] border-[0.5rem] border-text bg-text shadow-overlay">
          <InvitationCard card={GUEST_CARD} party={SAMPLE_PARTY} className="rounded-lg" label="Guest's view of the invitation" />
        </div>
      </div>
    </section>
  );
}

/** The real guest rows, frozen, with the headline and bar the host's meter draws from the same counts. */
export function GuestListSample() {
  return (
    <section aria-labelledby="manage-title" className={SPREAD}>
      <div className="grid gap-5 lg:col-span-4 lg:col-start-9 lg:row-start-1">
        <SectionTitle id="manage-title">Know who is coming, without asking</SectionTitle>
        <p className="max-w-[65ch] text-pretty text-body text-text-muted">
          The guest list shows where each family stands: opened, awaiting a reply, confirmed or declined. It updates on its own as replies arrive.
        </p>
      </div>
      <div className={`${STAGE} lg:col-span-7 lg:col-start-1 lg:row-start-1`}>
        <div className="grid w-full gap-4">
          <div className="grid gap-2">
            <p className="text-title tabular-nums">
              {METER.confirmedSeats} <span className="text-text-muted">of</span> {METER.allottedSeats} {METER.allottedSeats === 1 ? "seat" : "seats"} confirmed
            </p>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-border">
              <div className="h-full bg-success" style={{ width: `${CONFIRMED_PERCENT}%` }} />
            </div>
            <p className="text-label text-text-muted tabular-nums">
              {METER.maybe} maybe · {METER.no} declined · {METER.notOpened} not opened yet
            </p>
          </div>
          <ul inert className="divide-y divide-border rounded-md border border-border">
            {SAMPLE_GUESTS.map((party) => (
              <GuestRow key={party.id} party={party} actions={INERT_ACTIONS} />
            ))}
          </ul>
        </div>
      </div>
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
const PAPER_HEIGHT = "min(280px, 46vw)";

/** The same card at each paper size, bottom-aligned, with the real print artwork. */
export function PrintingSample() {
  return (
    <section aria-labelledby="print-title" className={SPREAD}>
      <div className={TEXT_LEFT}>
        <SectionTitle id="print-title">Print at home or send to a printer</SectionTitle>
        <ul className="grid gap-2 text-body">
          {PRINT_POINTS.map((point) => (
            <li key={point} className="flex gap-3">
              <span aria-hidden className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-primary" />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className={`${STAGE} ${PICTURE_RIGHT}`}>
        <div className="flex items-end justify-center gap-4 sm:gap-6">
          {PAPERS.map((paper) => (
            <figure key={paper.label} className="flex flex-col items-center justify-end gap-3" style={{ height: PAPER_HEIGHT }}>
              <div style={{ width: `calc(${PAPER_HEIGHT} * ${paper.w / 297})` }}>
                <InvitationCard card={PRINT_CARD} mode="print" aspect={paper.w / paper.h} label={`${paper.label}, print preview`} />
              </div>
              <figcaption className="whitespace-nowrap text-label text-text-muted">{paper.label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/** One closing action, after the last picture. */
export function StartBand() {
  return (
    <section aria-labelledby="start-title" className="grid gap-5 rounded-xl border border-border bg-surface-raised p-6 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-8">
      <div className="grid max-w-[50ch] gap-3">
        <PeopleGroup names={["Silva family", "Perera family", "Aunty Nimala", "Kasun & Dilini", "Ravindu", "Fernando family"]} size={40} max={6} />
        <h2 id="start-title" className="font-ceremony text-display text-text">
          Your first invitation takes a few minutes.
        </h2>
        <p className="text-pretty text-body text-text-muted">Sign in, choose a design and add your first family.</p>
      </div>
      <Link to="/login" search={{ next: "/invitations/new" }} className={buttonStyles({ variant: "primary", size: "lg", className: "justify-self-start sm:justify-self-auto" })}>
        Start an invitation
      </Link>
    </section>
  );
}

/** The site's footer: the product name, who built it and where the code is. */
export function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-6 text-label text-text-muted">
      <span className="font-ceremony text-body text-text">InviteMe</span>
      <span aria-hidden>·</span>
      <span>Built by Tenu22</span>
      <span aria-hidden>·</span>
      <a className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring" href="https://github.com/Tenuka22/invite-me" target="_blank" rel="noreferrer">
        Source code
      </a>
    </footer>
  );
}
