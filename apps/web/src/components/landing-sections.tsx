import { AnimatedNumber } from "@invite-me/ui/components/animated-number";
import { cn } from "@invite-me/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { Plus, ArrowRight } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { AuthorNote } from "@/components/author-note";
import { HeroSheaf, Leaf, type LeafCounts, type LeafState, Sheaf, Sprig } from "@/components/betel";
import { DesignCarousel } from "@/components/design-carousel";
import { GitHubMark, REPO_URL } from "@/components/github-mark";
import { OG_VERSION, QUESTIONS } from "@/lib/seo";
import { PeopleGroup, PersonAvatar } from "@/components/person-avatar";
import { type SizeId, SIZES } from "@/components/print-sheet";
import { Tilt } from "@/components/tilt";
import { NO_GUEST, SAMPLE_PARTY } from "@/presets/sample";
import type { GuestPartyView } from "@/presets/types";

/** One content column for every landing section. */
const WRAP = "mx-auto w-full max-w-(--content-max) px-(--gutter)";
const SECTION = `${WRAP} py-20 md:py-32`;
const TITLE =
  "max-w-[14ch] text-balance font-ceremony text-[clamp(2.75rem,6.4vw,5.5rem)] leading-[0.9] tracking-[-0.025em]";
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
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-svh flex-col overflow-hidden bg-young"
    >
      <div className="flex flex-1 items-start px-(--gutter) pt-28 md:items-center md:px-[5vw] md:pt-20">
        <h1
          id="hero-title"
          className="-ml-[0.04em] whitespace-nowrap font-ceremony text-[47vw] leading-[0.72] tracking-[-0.03em] md:text-[min(44vw,80svh)]"
        >
          <span className="sr-only">
            Come. Online wedding invitations for Sri Lanka, with a private link for every family.
          </span>
          <span aria-hidden>
            {[..."Come."].map((letter, i) => (
              <span
                key={i}
                className="letter-rise origin-bottom"
                style={{ animationDelay: `${i * 70}ms` }}
              >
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

/** The four answers, with how many of the 40 sample seats gave each. */
const STATES: { state: LeafState; name: string; text: string; seats: number }[] = [
  { state: "coming", name: "Coming", text: "The leaf turns green.", seats: 24 },
  { state: "maybe", name: "Maybe", text: "Half filled, so you know to ask again.", seats: 6 },
  {
    state: "declined",
    name: "Can't come",
    text: "The leaf dries, and the seat is free.",
    seats: 4,
  },
  { state: "waiting", name: "No reply", text: "A dotted leaf, still waiting.", seats: 6 },
];
const SAMPLE_COUNTS = Object.fromEntries(STATES.map((s) => [s.state, s.seats])) as LeafCounts;

/** Where the leaf comes from and how to read it: a sample list as one sheaf, and a key that picks its leaves out. */
export function Betel() {
  const sheaf = useRef<HTMLDivElement>(null);
  const seen = useInView(sheaf, { once: true, amount: 0.3 });
  const [only, setOnly] = useState<LeafState | null>(null);
  return (
    <section aria-labelledby="betel-title" className="bg-betel">
      <div className={cn(SECTION, "grid gap-12 md:py-24")}>
        <div className="grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <div className="grid gap-6">
            <h2 id="betel-title" className={TITLE}>
              A sheaf of betel is how you ask.
            </h2>
            <p className="max-w-[44ch] text-pretty text-lead">
              In Sri Lanka, close family are traditionally invited to a wedding with a sheaf of
              betel leaves. Here, every seat you offer is a leaf.
            </p>
          </div>
          <div ref={sheaf} className="aspect-[2/1.12] w-full">
            {/* Drawn when it is reached, so the leaves open in front of the reader. */}
            {seen ? (
              <Sheaf
                counts={SAMPLE_COUNTS}
                only={only}
                label="A sample guest list of 40 seats: 24 coming, 6 maybe, 4 can't come and 6 with no reply"
              />
            ) : null}
          </div>
        </div>
        <ul
          className="grid border-t-[3px] border-text sm:grid-cols-2 lg:grid-cols-4"
          onPointerLeave={() => setOnly(null)}
        >
          {STATES.map((s) => (
            <li
              key={s.state}
              className="border-b border-border sm:odd:border-r lg:border-b-0 lg:border-r lg:last:border-r-0"
            >
              <button
                type="button"
                aria-pressed={only === s.state}
                onPointerEnter={(event) => event.pointerType === "mouse" && setOnly(s.state)}
                onClick={(event) => {
                  // A mouse already picked it out by pointing.
                  if ((event.nativeEvent as PointerEvent).pointerType !== "mouse")
                    setOnly((now) => (now === s.state ? null : s.state));
                }}
                onBlur={() => setOnly(null)}
                className={cn(
                  "group grid h-full w-full grid-cols-[3.25rem_minmax(0,1fr)] items-start gap-4 px-4 py-5 text-left transition-colors duration-(--duration-base)",
                  only === s.state && "bg-[#1b4a38]",
                )}
              >
                <Leaf
                  state={s.state}
                  className="w-full origin-bottom transition-transform duration-(--duration-slow) group-hover:-rotate-12"
                />
                <span className="grid gap-0.5">
                  <span className="flex items-baseline justify-between gap-3 font-ceremony text-heading leading-tight">
                    {s.name}
                    <span className="tabular-nums">{s.seats}</span>
                  </span>
                  <span className="text-pretty text-body text-text-muted">{s.text}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The real designs, held like a hand of cards that turns. */
export function Designs() {
  return (
    <section aria-labelledby="designs-title" className="py-20 md:py-24">
      <div className={cn(WRAP, "grid gap-6 pb-6 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16")}>
        <h2 id="designs-title" className={TITLE}>
          Choose the card they open.
        </h2>
        <p className="max-w-[44ch] text-pretty text-lead text-text-muted">
          Open any design and try it as a guest would. When one feels right, add your names, date
          and venue.
        </p>
      </div>
      <DesignCarousel />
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
const NO_LEAVES: LeafCounts = { coming: 0, maybe: 0, declined: 0, waiting: 0 };
const DEMO_SEATS = DEMO.reduce((sum, family) => sum + family.seats, 0);
const NEXT: Record<LeafState, LeafState> = {
  waiting: "coming",
  coming: "maybe",
  maybe: "declined",
  declined: "waiting",
};
const NAME = Object.fromEntries(STATES.map((s) => [s.state, s.name])) as Record<LeafState, string>;

/** Replies arriving, live: each family answers in turn once this is on screen, and a tap changes any answer. */
export function ReplyDemo() {
  const list = useRef<HTMLUListElement>(null);
  const seen = useInView(list, { once: true, amount: 0.4 });
  const still = useReducedMotion();
  const touched = useRef(new Set<number>());
  const [answers, setAnswers] = useState<LeafState[]>(() => DEMO.map(() => "waiting"));
  const seats = (state: LeafState) =>
    DEMO.reduce((sum, family, i) => sum + (answers[i] === state ? family.seats : 0), 0);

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
      <div className={cn(SECTION, "grid gap-12 md:gap-16 md:py-24")}>
        <div className="grid gap-10 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
          <div className="grid gap-6">
            <h2 id="manage-title" className={TITLE}>
              Know who is coming, without asking.
            </h2>
            <p className="max-w-[40ch] text-pretty text-lead">
              Each reply turns that family&apos;s leaves and moves your count.
            </p>
          </div>
          <div className="flex items-end gap-5" aria-live="polite">
            <AnimatedNumber
              value={seats("coming")}
              duration={0.6}
              startOnView={false}
              className="min-w-[0.55em] font-ceremony text-[clamp(8rem,17vw,15rem)] leading-[0.72] tracking-[-0.05em]"
            />
            <p className="grid text-lead">
              <span className="font-ceremony text-heading leading-tight">
                of {DEMO_SEATS} seats coming
              </span>
              <span>
                {seats("maybe")} maybe, {seats("declined")} can&apos;t come
              </span>
              <span>
                {seats("waiting") ? `${seats("waiting")} still to reply` : "Everyone has replied"}
              </span>
            </p>
          </div>
        </div>
        <div>
          <ul ref={list} className="grid border-y-[3px] border-text lg:grid-cols-5">
            {DEMO.map((family, i) => {
              const state = answers[i]!;
              return (
                <li
                  key={family.name}
                  className="border-border max-lg:border-b max-lg:last:border-b-0 lg:border-r lg:last:border-r-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      touched.current.add(i);
                      answer(i, (now) => NEXT[now]);
                    }}
                    aria-label={`${family.name}, ${family.seats} ${family.seats === 1 ? "seat" : "seats"}, ${NAME[state]}. Change their answer`}
                    className="group grid w-full grid-cols-[auto_minmax(0,1fr)_7rem] items-center gap-x-4 py-3 text-left transition-colors duration-(--duration-base) hover:bg-[#dbe9a3] sm:px-3 lg:h-full lg:grid-cols-1 lg:justify-items-center lg:px-3 lg:pb-7 lg:pt-8 lg:text-center"
                  >
                    {/* Each family holds its own sprig: a leaf for every seat. */}
                    <Sprig
                      counts={{ ...NO_LEAVES, [state]: family.seats }}
                      className="order-3 w-full lg:order-none lg:w-[92%]"
                    />
                    <span
                      aria-hidden
                      className="transition-transform duration-(--duration-base) group-hover:-rotate-6 group-active:scale-90 lg:-mt-1"
                    >
                      <PersonAvatar name={family.name} size={64} />
                    </span>
                    <span className="min-w-0 lg:mt-4">
                      <span className="block font-ceremony text-heading leading-none lg:text-[1.75rem]">
                        {family.name}
                      </span>
                      <motion.span
                        key={state}
                        initial={{ y: 6, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="mt-1.5 block text-body font-semibold"
                      >
                        {NAME[state]}
                      </motion.span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-label font-semibold">
            Sample families. Press one to change their answer.
          </p>
        </div>
      </div>
    </section>
  );
}

const GUEST_POINTS = [
  "A greeting with their own name",
  "Their seats and table",
  "A map to the venue",
  "Yes, maybe or no, and how many are coming",
];

/** A guest's view of the invitation: a picture of the real card, drawn by `scripts/seo-assets.ts`. */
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
          <p className="max-w-[48ch] text-pretty text-body text-text-muted">
            Guests need no app. Nobody sees another family&apos;s page, and a link you turn off
            stops working at once.
          </p>
        </div>
        <Tilt className="mx-auto w-full max-w-[21rem]">
          <div className="paper aspect-[9/16] w-full overflow-hidden">
            <img
              src={`/thumbs/home-guest.webp?v=${OG_VERSION}`}
              alt="Guest's view of the invitation"
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </div>
        </Tilt>
      </div>
    </section>
  );
}

/** The three papers at their true sizes next to each other, as a share of the desk's width. */
const PAPERS: {
  size: SizeId;
  use: string;
  party: GuestPartyView;
  left: number;
  top: number;
  rotate: number;
}[] = [
  { size: "a4", use: "for the door", party: NO_GUEST, left: 0, top: 2, rotate: -5 },
  { size: "a5", use: "to post", party: SAMPLE_PARTY, left: 40, top: 17, rotate: 4 },
  {
    size: "a6",
    use: "to put in their hand",
    party: { ...NO_GUEST, displayName: "Aunty Kumari", ageGroup: "elder", seats: 1 },
    left: 71,
    top: 40,
    rotate: 11,
  },
];
/** Desk width taken by one millimetre of paper. */
const DESK_PER_MM = 52 / SIZES.a4.w;

/** Pictures of the real print artwork on three papers. They start in one pile and spread when you reach them. */
export function PrintSection() {
  const desk = useRef<HTMLDivElement>(null);
  const seen = useInView(desk, { once: true, amount: 0.35 });
  return (
    <section aria-labelledby="print-title" className="overflow-x-clip bg-areca">
      <div className={cn(SECTION, "grid items-center gap-14 lg:grid-cols-[5fr_7fr] lg:gap-16")}>
        <div className="grid gap-8">
          <h2 id="print-title" className={TITLE}>
            Print one for the elders.
          </h2>
          <p className="max-w-[40ch] text-pretty text-lead">
            The same design on paper, with their name on it. Print at home, or save a PDF with crop
            marks for the print shop.
          </p>
          <ul className="max-w-md border-t border-border">
            {PAPERS.map((paper) => (
              <li
                key={paper.size}
                className="flex items-baseline justify-between gap-4 border-b border-border py-3.5"
              >
                <span className="font-ceremony text-title">{SIZES[paper.size].label}</span>
                <span className="text-text-muted">{paper.use}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          ref={desk}
          role="img"
          aria-label="The same invitation as an A4 poster, an A5 invitation and an A6 card for Aunty Kumari"
          className="relative aspect-[100/88] w-full"
        >
          {PAPERS.map((paper, i) => {
            const { w, h } = SIZES[paper.size];
            return (
              <motion.div
                key={paper.size}
                className="absolute shadow-overlay"
                style={{
                  width: `${w * DESK_PER_MM}%`,
                  aspectRatio: `${w} / ${h}`,
                  top: `${paper.top}%`,
                  zIndex: i,
                }}
                initial={{ left: "24%", rotate: 0 }}
                animate={seen ? { left: `${paper.left}%`, rotate: paper.rotate } : undefined}
                whileHover={{ scale: 1.04, rotate: 0 }}
                transition={{ ...SPRING, delay: i * 0.08 }}
              >
                <img
                  src={`/thumbs/home-print-${paper.size}.webp?v=${OG_VERSION}`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const CROWD = [
  "Silva family",
  "Aunty Nirmala",
  "Uncle Ranjith",
  "Kasun & Dilini",
  "Perera family",
  "Aunty Kumari",
  "Ravindu",
];

export function StartBand() {
  return (
    <section aria-labelledby="start-title" className="relative isolate overflow-hidden bg-young">
      {/* Everyone has said yes: the whole sheaf is green. */}
      <div
        aria-hidden
        className="absolute -bottom-px right-[-6vw] -z-1 w-[min(54vw,64rem)] max-lg:hidden"
      >
        <Sheaf counts={{ ...NO_LEAVES, coming: 44 }} label="" />
      </div>
      <div className={cn(SECTION, "grid justify-items-start gap-8")}>
        <div className="max-sm:[zoom:0.75]">
          <PeopleGroup names={CROWD} size={72} max={7} />
        </div>
        <h2
          id="start-title"
          className={cn(TITLE, "text-[clamp(3.5rem,11vw,10rem)] leading-[0.84]")}
        >
          Who will you ask first?
        </h2>
        <p className="max-w-[40ch] text-pretty text-lead font-semibold">
          Sign in, choose a design and add your first family.
        </p>
        <StartAction />
      </div>
    </section>
  );
}

/** The plain answers people and search engines look for. Closed until asked. */
export function Questions() {
  return (
    <section aria-labelledby="questions-title" className="bg-background">
      <div className={cn(SECTION, "grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16")}>
        <h2 id="questions-title" className={TITLE}>
          Before you send the first one.
        </h2>
        <div className="border-t-[3px] border-text">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q} className="group border-b border-border">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-lead font-bold">
                {q}
                <Plus
                  className="size-6 shrink-0 transition-transform duration-(--duration-base) group-open:rotate-45"
                  aria-hidden
                />
              </summary>
              <p className="max-w-[60ch] pb-5 text-body text-text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

const FOOTER_PAGES = [
  { label: "Designs", to: "/designs" },
  { label: "Guest list", to: "/", hash: "manage" },
  { label: "Sign in", to: "/login" },
  { label: "Privacy policy", to: "/privacy" },
  { label: "Terms of use", to: "/terms" },
] as const satisfies readonly { label: string; to: string; hash?: string }[];

export function SiteFooter() {
  return (
    <footer className="bg-betel">
      <div
        className={cn(
          WRAP,
          "grid gap-12 py-16 md:py-24 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16",
        )}
      >
        <AuthorNote />
        <nav aria-label="Pages">
          <ul className="border-t-[3px] border-text text-lead font-bold">
            {FOOTER_PAGES.map((page) => (
              <li key={page.label} className="border-b border-border">
                <Link
                  to={page.to}
                  hash={"hash" in page ? page.hash : undefined}
                  className="group flex min-h-14 items-center justify-between gap-4"
                >
                  {page.label}
                  <ArrowRight
                    className="size-5 transition-transform duration-(--duration-base) group-hover:translate-x-1"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div
        className={cn(
          WRAP,
          "flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-border py-8 text-label",
        )}
      >
        <span className="font-ceremony text-heading">Invite Me</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          <a
            className="inline-flex min-h-11 items-center font-bold"
            href="https://tenu22.dev"
            target="_blank"
            rel="noopener"
          >
            More by Tenuka
          </a>
          <a
            className="inline-flex min-h-11 items-center gap-2 font-bold"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
          >
            <GitHubMark className="size-5" /> GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
