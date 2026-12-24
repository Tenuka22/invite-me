import { PRESETS as PRESET_IDS } from "@invite-me/api/invites/card";
import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { cn } from "@invite-me/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { AuthorNote } from "@/components/author-note";
import { HeroSheaf, Leaf, type LeafState } from "@/components/betel";
import { GitHubMark, REPO_URL } from "@/components/github-mark";
import { InvitationCard } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { PeopleGroup, PersonAvatar } from "@/components/person-avatar";
import { type SizeId, SIZES, SheetPreview, layoutFor } from "@/components/print-sheet";
import { Tilt } from "@/components/tilt";
import { PRESETS } from "@/presets";
import { NO_GUEST, SAMPLE_PARTY, sampleCard } from "@/presets/sample";
import type { GuestPartyView } from "@/presets/types";

/** One content column for every landing section. */
const WRAP = "mx-auto w-full max-w-(--content-max) px-(--gutter)";
const SECTION = `${WRAP} py-20 md:py-32`;
const TITLE = "max-w-[14ch] text-balance font-ceremony text-[clamp(2.75rem,6.4vw,5.5rem)] leading-[0.9] tracking-[-0.025em]";
const SPRING = { type: "spring", stiffness: 140, damping: 18 } as const;

/** The one action of the page. */
function StartAction() {
  return (
    <Link
      to="/login"
      search={{ next: "/invitations/new" }}
      className="inline-flex min-h-13 items-center rounded-md bg-areca px-7 text-body font-bold text-white no-underline transition-[background-color,transform] duration-(--duration-base) hover:bg-areca-hover active:scale-[0.96]"
    >
      Make your invitation
    </Link>
  );
}

/** One word, asked with a full sheaf of betel laid across it. */
export function HomeHero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-svh flex-col overflow-hidden bg-young">
      <div className="flex flex-1 items-start px-(--gutter) pt-28 md:items-center md:px-[5vw] md:pt-20">
        <h1 id="hero-title" className="-ml-[0.04em] whitespace-nowrap font-ceremony text-[47vw] leading-[0.72] tracking-[-0.03em] md:text-[min(44vw,80svh)]">
          <span className="sr-only">Come.</span>
          <span aria-hidden>
            {[..."Come."].map((letter, i) => (
              <span key={i} className="letter-rise origin-bottom" style={{ animationDelay: `${i * 70}ms` }}>
                {letter}
              </span>
            ))}
          </span>
        </h1>
      </div>
      <HeroSheaf className="pointer-events-none absolute right-[-52vw] top-[calc(47vw+3.75rem)] w-[150vw] md:bottom-[-5vw] md:right-[-3vw] md:top-auto md:w-[min(54vw,104svh)]" />
      <div className="relative grid justify-items-start gap-6 px-(--gutter) pb-8 md:px-[5vw] md:pb-12">
        <p className="max-w-[31ch] text-pretty text-lead font-semibold md:text-title">
          With Invite Me, every family gets a private link on WhatsApp, and you see who says yes.
        </p>
        <StartAction />
      </div>
    </section>
  );
}

const STATES: { state: LeafState; name: string; text: string }[] = [
  { state: "coming", name: "Coming", text: "The leaf turns green." },
  { state: "maybe", name: "Maybe", text: "Half filled, so you know to ask again." },
  { state: "declined", name: "Can't come", text: "The leaf dries, and the seat is free." },
  { state: "waiting", name: "No reply", text: "A dotted leaf, still waiting." },
];

/** Where the leaf comes from and how to read it. */
export function Betel() {
  return (
    <section aria-labelledby="betel-title" className="bg-betel">
      <div className={SECTION}>
        <div className="grid gap-8 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
          <h2 id="betel-title" className={TITLE}>
            A sheaf of betel is how you ask.
          </h2>
          <p className="max-w-[44ch] text-pretty text-lead">
            In Sri Lanka, close family are traditionally invited to a wedding with a sheaf of betel leaves. Here, every seat you offer is a leaf.
          </p>
        </div>
        <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-12 md:mt-24 lg:grid-cols-4">
          {STATES.map((s, i) => (
            <li key={s.state} className="grid content-start gap-1.5">
              <motion.div
                className="mb-4 w-full max-w-36 origin-bottom"
                initial={{ rotate: -40, scale: 0.4 }}
                whileInView={{ rotate: 0, scale: 1 }}
                whileHover={{ rotate: 8 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ ...SPRING, delay: i * 0.09 }}
              >
                <Leaf state={s.state} className="w-full" />
              </motion.div>
              <h3 className="font-ceremony text-heading leading-tight">{s.name}</h3>
              <p className="max-w-[26ch] text-body text-text-muted">{s.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The real designs, dealt onto the page like cards. */
export function Designs() {
  return (
    <section aria-labelledby="designs-title" className={cn(SECTION, "overflow-x-clip")}>
      <div className="grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
        <h2 id="designs-title" className={TITLE}>
          Choose the card they open.
        </h2>
        <p className="max-w-[44ch] text-pretty text-lead text-text-muted">Open any design and try it as a guest would. When one feels right, add your names, date and venue.</p>
      </div>
      <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-16 md:gap-x-8 lg:grid-cols-4">
        {PRESET_IDS.map((id, i) => (
          <li key={id} data-tilt-area className="group relative grid content-start gap-6">
            <motion.div
              initial={{ y: 90, rotate: ((i % 4) - 1.5) * 7 }}
              whileInView={{ y: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ ...SPRING, delay: (i % 4) * 0.05 }}
            >
              <Tilt>
                <InvitationThumb card={sampleCard(id)} size="lg" className="w-full" />
              </Tilt>
            </motion.div>
            <div className="grid gap-1">
              <h3 className="font-ceremony text-title leading-tight">
                <Link to="/designs/$preset" params={{ preset: id }} className="after:absolute after:inset-0">
                  {PRESETS[id].name}
                </Link>
              </h3>
              <p className="text-pretty text-label text-text-muted">{PRESETS[id].blurb}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Sample families for the reply demo. The names are invented; nothing here is real data. */
const DEMO: { name: string; seats: number; answer: LeafState }[] = [
  { name: "Silva family", seats: 4, answer: "coming" },
  { name: "Aunty Nirmala", seats: 2, answer: "coming" },
  { name: "Kasun & Dilini", seats: 2, answer: "maybe" },
  { name: "Uncle Ranjith", seats: 1, answer: "declined" },
  { name: "Perera family", seats: 3, answer: "coming" },
];
const DEMO_SEATS = DEMO.reduce((sum, family) => sum + family.seats, 0);
const NEXT: Record<LeafState, LeafState> = { waiting: "coming", coming: "maybe", maybe: "declined", declined: "waiting" };
const NAME = Object.fromEntries(STATES.map((s) => [s.state, s.name])) as Record<LeafState, string>;

/** Replies arriving, live: each family answers in turn once this is on screen, and a tap changes any answer. */
export function ReplyDemo() {
  const list = useRef<HTMLUListElement>(null);
  const seen = useInView(list, { once: true, amount: 0.4 });
  const still = useReducedMotion();
  const touched = useRef(new Set<number>());
  const [answers, setAnswers] = useState<LeafState[]>(() => DEMO.map(() => "waiting"));
  const coming = DEMO.reduce((sum, family, i) => sum + (answers[i] === "coming" ? family.seats : 0), 0);

  function answer(index: number, to: (now: LeafState) => LeafState) {
    setAnswers((all) => all.map((now, i) => (i === index ? to(now) : now)));
  }
  useEffect(() => {
    if (!seen) return;
    const timers = DEMO.map((family, i) =>
      window.setTimeout(
        () => {
          // An answer the visitor already changed is theirs.
          if (!touched.current.has(i)) answer(i, () => family.answer);
        },
        still ? 0 : 500 + i * 850,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [seen, still]);

  return (
    <section id="manage" aria-labelledby="manage-title" className="scroll-mt-16 bg-young">
      <div className={cn(SECTION, "grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20")}>
        <div className="flex flex-col justify-between gap-10">
          <div className="grid gap-6">
            <h2 id="manage-title" className={TITLE}>
              Know who is coming, without asking.
            </h2>
            <p className="max-w-[40ch] text-pretty text-lead">Each reply turns that family&apos;s leaves and moves your count.</p>
          </div>
          <p className="grid gap-3 text-lead font-bold" aria-live="polite">
            <AnimatedNumber value={coming} duration={0.6} startOnView={false} className="font-ceremony text-[clamp(8rem,16vw,14rem)] leading-[0.74] tracking-[-0.05em]" />
            of {DEMO_SEATS} seats coming
          </p>
        </div>
        <div>
          <ul ref={list} className="border-b-2 border-text">
            {DEMO.map((family, i) => {
              const state = answers[i]!;
              return (
                <li key={family.name} className="border-t-2 border-text">
                  <button
                    type="button"
                    onClick={() => {
                      touched.current.add(i);
                      answer(i, (now) => NEXT[now]);
                    }}
                    aria-label={`${family.name}, ${NAME[state]}. Change their answer`}
                    className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4 text-left md:gap-6 md:py-5"
                  >
                    <span aria-hidden className="transition-transform duration-(--duration-base) group-hover:-rotate-6 group-active:scale-90 max-sm:[&>*]:size-12!">
                      <PersonAvatar name={family.name} size={72} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-ceremony text-[clamp(1.625rem,3.6vw,2.875rem)] font-extrabold leading-[0.95] tracking-[-0.02em]">{family.name}</span>
                      <span className="mt-1 block text-body font-semibold">{NAME[state]}</span>
                    </span>
                    <span aria-hidden className="flex">
                      {Array.from({ length: family.seats }, (_, seat) => (
                        <motion.span
                          key={`${seat}-${state}`}
                          className="-ml-1 block origin-bottom sm:ml-0"
                          initial={{ rotate: -60, scale: 0.3 }}
                          animate={{ rotate: 0, scale: 1 }}
                          transition={{ type: "spring", stiffness: 260, damping: 14, delay: seat * 0.07 }}
                        >
                          <Leaf state={state} className="w-6 sm:w-9 md:w-12" />
                        </motion.span>
                      ))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-label font-semibold">Sample families. Tap one to change their answer.</p>
        </div>
      </div>
    </section>
  );
}

const GUEST_CARD = sampleCard("sanni-tiles");
const GUEST_POINTS = ["A greeting with their own name", "Their seats and table", "A map to the venue", "Yes, maybe or no, and how many are coming"];

/** A guest's view of the invitation. The preview is the real card. */
export function GuestExperience() {
  return (
    <section aria-labelledby="guest-title" className="bg-betel">
      <div className={cn(SECTION, "grid items-center gap-14 lg:grid-cols-[7fr_5fr] lg:gap-16")}>
        <div className="grid justify-items-start gap-8">
          <h2 id="guest-title" className={TITLE}>
            Each family opens their own page.
          </h2>
          <ul className="w-full max-w-xl border-t border-border text-lead">
            {GUEST_POINTS.map((point) => (
              <li key={point} className="border-b border-border py-4">
                {point}
              </li>
            ))}
          </ul>
          <p className="max-w-[48ch] text-pretty text-body text-text-muted">Guests need no app. Nobody sees another family&apos;s page, and a link you turn off stops working at once.</p>
        </div>
        <Tilt className="mx-auto w-full max-w-[21rem]">
          <InvitationCard card={GUEST_CARD} party={SAMPLE_PARTY} label="Guest's view of the invitation" />
        </Tilt>
      </div>
    </section>
  );
}

const PRINT_CARD = sampleCard("traditional-golden-caller");
/** The three papers at their true sizes next to each other, as a share of the desk's width. */
const PAPERS: { size: SizeId; use: string; party: GuestPartyView; left: number; top: number; rotate: number }[] = [
  { size: "a4", use: "for the door", party: NO_GUEST, left: 0, top: 2, rotate: -5 },
  { size: "a5", use: "to post", party: SAMPLE_PARTY, left: 40, top: 17, rotate: 4 },
  { size: "a6", use: "to put in their hand", party: { ...NO_GUEST, displayName: "Aunty Kumari", ageGroup: "elder", seats: 1 }, left: 71, top: 40, rotate: 11 },
];
/** Desk width taken by one millimetre of paper. */
const DESK_PER_MM = 52 / SIZES.a4.w;

/** The real print artwork on three papers. They start in one pile and spread when you reach them. */
export function PrintSection() {
  const desk = useRef<HTMLDivElement>(null);
  const near = useInView(desk, { once: true, margin: "400px" });
  const seen = useInView(desk, { once: true, amount: 0.35 });
  return (
    <section aria-labelledby="print-title" className="overflow-x-clip bg-areca">
      <div className={cn(SECTION, "grid items-center gap-14 lg:grid-cols-[5fr_7fr] lg:gap-16")}>
        <div className="grid gap-8">
          <h2 id="print-title" className={TITLE}>
            Print one for the elders.
          </h2>
          <p className="max-w-[40ch] text-pretty text-lead">The same design on paper, with their name on it. Print at home, or save a PDF with crop marks for the print shop.</p>
          <ul className="max-w-md border-t border-border">
            {PAPERS.map((paper) => (
              <li key={paper.size} className="flex items-baseline justify-between gap-4 border-b border-border py-3.5">
                <span className="font-ceremony text-title">{SIZES[paper.size].label}</span>
                <span className="text-text-muted">{paper.use}</span>
              </li>
            ))}
          </ul>
        </div>
        <div ref={desk} role="img" aria-label="The same invitation as an A4 poster, an A5 invitation and an A6 card for Aunty Kumari" className="relative aspect-[100/88] w-full">
          {PAPERS.map((paper, i) => {
            const spec = { size: paper.size, landscape: false, marks: false };
            const { w, h } = SIZES[paper.size];
            return (
              <motion.div
                key={paper.size}
                className="absolute shadow-overlay"
                style={{ width: `${w * DESK_PER_MM}%`, aspectRatio: `${w} / ${h}`, top: `${paper.top}%`, zIndex: i }}
                initial={{ left: "24%", rotate: 0 }}
                animate={seen ? { left: `${paper.left}%`, rotate: paper.rotate } : undefined}
                whileHover={{ scale: 1.04, rotate: 0 }}
                transition={{ ...SPRING, delay: i * 0.08 }}
              >
                {near ? <SheetPreview card={PRINT_CARD} party={paper.party} {...layoutFor(spec)} marks={false} className="size-full rounded-none bg-[#fbf6e9] p-0 md:p-0" /> : null}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const CROWD = ["Silva family", "Aunty Nirmala", "Uncle Ranjith", "Kasun & Dilini", "Perera family", "Aunty Kumari", "Ravindu"];

export function StartBand() {
  return (
    <section aria-labelledby="start-title" className="bg-young">
      <div className={cn(SECTION, "grid justify-items-start gap-8")}>
        <div className="max-sm:[zoom:0.75]">
          <PeopleGroup names={CROWD} size={72} max={7} />
        </div>
        <h2 id="start-title" className={cn(TITLE, "text-[clamp(3.5rem,11vw,10rem)] leading-[0.84]")}>
          Who will you ask first?
        </h2>
        <p className="max-w-[40ch] text-pretty text-lead font-semibold">Sign in, choose a design and add your first family.</p>
        <StartAction />
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-betel">
      <AuthorNote className={cn(WRAP, "py-16 md:py-24")} />
      <div className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-border py-8 text-label")}>
        <span className="font-ceremony text-heading">Invite Me</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          <a className="inline-flex min-h-11 items-center" href="#manage">Guest list</a>
          <a className="inline-flex min-h-11 items-center gap-2 font-bold" href={REPO_URL} target="_blank" rel="noreferrer">
            <GitHubMark className="size-5" /> GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
