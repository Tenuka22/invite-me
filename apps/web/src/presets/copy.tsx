import { type Card, cardDateParts, formatTime, hostBlock } from "@invite-me/api/invites/card";
import { type ComponentType, createContext, useContext, useEffect, useState } from "react";

import type { GuestPageProps } from "./types";

/**
 * Guest-page language. Everything fixed that a guest reads or hears switches, and so does the wording a
 * host picked from the editor's list. Names, hosts, the venue, rules and typed wording stay as typed.
 */
export type Locale = "en" | "si";

type Answer = "yes" | "maybe" | "no";
type Status = Answer | "pending";

/** Every string the guest page shows of its own. A missing key in either language is a type error. */
export type Catalogue = {
  /** The other language's button, in this language's own script. */
  switchShort: string;
  switchName: string;
  pageTitle: string;
  close: string;
  badge: Record<Status, string>;
  cta: Record<Status, string>;
  willAttend: string;
  answer: Record<Answer, string>;
  confirmed: Record<Answer, { title: string; detail: string }>;
  confirmedCount: (coming: number, seats: number) => string;
  countBefore: (seats: number) => string;
  countAfter: (seats: number) => string;
  howMany: string;
  oneFewer: string;
  oneMore: string;
  saving: string;
  changeAnswer: string;
  replyFailed: (message: string) => string;
  beforeYouGo: string;
  /** Follows the couple's names, which stand on their own line. */
  wouldLove: string;
  notNow: string;
  moreInfo: string;
  theDetails: string;
  tabs: { details: string; schedule: string; contact: string };
  countdownHere: string;
  today: string;
  /** The words either side of the rolling number. */
  daysToGo: (days: number) => readonly [before: string, after: string];
  when: string;
  where: string;
  venueDetails: { hall: string; address: string; parking: string; directions: string; dressCode: string; venuePhone: string };
  yourTable: string;
  seeTable: string;
  followLine: string;
  followFromStairs: string;
  lookForName: string;
  mapOf: (place: string) => string;
  zoomIn: string;
  zoomOut: string;
  openMaps: string;
  secondVenue: string;
  getDirections: string;
  addCalendar: string;
  questions: string;
  call: (name: string) => string;
  share: string;
  shareText: (name: string) => string;
  beginsAt: (place: string) => string;
  begins: string;
  ends: string;
  invited: string;
  seats: (n: number) => string;
  invitation: string;
  invitationFor: (name: string) => string;
  greet: (name: string, age: string | null) => string;
  /** A schedule line: the item and its time. */
  eventAt: (label: string, time: string) => string;
  range: (from: string, to: string) => readonly [between: string, end: string];
  moreInSchedule: (n: number) => string;
  /** The back of the golden pendant: a lead, a large number and a tail. Zero is the day itself. */
  pendant: (days: number) => readonly [lead: string, count: string, tail: string];
  /** The back of the palace date, read across the same way. */
  daysLine: (days: number) => readonly [lead: string, count: string, tail: string];
  tapForDays: string;
  tapToOpen: string;
  welcome: string;
  nameJoin: string;
  musicOn: string;
  musicOff: string;
  floatLamp: string;
  floatLampHint: string;
  printBirds: string;
  tapToPrint: string;
  creditPaper: string;
  creditFaces: string;
  creditAnd: string;
};

const EN: Catalogue = {
  switchShort: "EN",
  switchName: "English",
  pageTitle: "You're invited",
  close: "Close",
  badge: { pending: "No reply yet", yes: "You're coming", maybe: "Maybe", no: "Can't come" },
  cta: { pending: "Will you attend?", yes: "Coming · Change", maybe: "Maybe · Change", no: "Not coming · Change" },
  willAttend: "Will you attend?",
  answer: { yes: "Yes, we'll come", maybe: "Not sure yet", no: "Can't make it" },
  confirmed: {
    yes: { title: "You're coming", detail: "We can't wait to celebrate with you." },
    maybe: { title: "Maybe", detail: "Please tell us when you know." },
    no: { title: "Not coming", detail: "You'll be missed. Thank you for letting us know." },
  },
  confirmedCount: (coming, seats) => `${coming} of ${seats}`,
  countBefore: () => "Coming",
  countAfter: (seats) => `of ${seats}`,
  howMany: "How many of you are coming",
  oneFewer: "One fewer",
  oneMore: "One more",
  saving: "Saving",
  changeAnswer: "Change answer",
  replyFailed: (message) => message,
  beforeYouGo: "Before you go",
  wouldLove: "would love to know if you can come.",
  notNow: "Not now",
  moreInfo: "More information",
  theDetails: "The details",
  tabs: { details: "Details", schedule: "Schedule", contact: "Contact" },
  countdownHere: "The celebration is here",
  today: "Today",
  daysToGo: (days) => ["", days === 1 ? "day to go" : "days to go"],
  when: "When",
  where: "Where",
  venueDetails: { hall: "Hall", address: "Address", parking: "Parking", directions: "Directions", dressCode: "Dress code", venuePhone: "Phone" },
  yourTable: "Your table",
  seeTable: "See where it is",
  followLine: "Follow the line from the entrance.",
  followFromStairs: "Follow the line from the stairs.",
  lookForName: "Look for this name when you arrive.",
  mapOf: (place) => `Map showing ${place}`,
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  openMaps: "Open in Google Maps",
  secondVenue: "Second venue",
  getDirections: "Directions",
  addCalendar: "Add to calendar",
  questions: "Questions about the day",
  call: (name) => `Call ${name}`,
  share: "Share this invitation",
  shareText: (name) => `${name}, you're invited.`,
  beginsAt: (place) => `Celebration begins at ${place}`,
  begins: "Celebration begins",
  ends: "Celebration ends",
  invited: "Invited",
  seats: (n) => `${n}\u00a0seats`,
  invitation: "Invitation",
  invitationFor: (name) => `Invitation for ${name}`,
  greet: (name, age) => (age === "teen" ? `Hi ${name},` : age === "elder" ? `Respected ${name},` : `Dear ${name},`),
  eventAt: (label, time) => [label, time].filter(Boolean).join(" at "),
  range: () => [" to ", ""],
  moreInSchedule: (n) => `+ ${n} more in the schedule`,
  pendant: (days) => (days === 0 ? ["", "", "Today"] : days > 0 ? ["In", `${days}`, days === 1 ? "day" : "days"] : ["Days", `${-days}`, "ago"]),
  daysLine: (days) =>
    days === 0 ? ["It is", "", "today"] : [days > 0 ? "Only" : "It was", `${Math.abs(days)}`, `${Math.abs(days) === 1 ? "day" : "days"} ${days > 0 ? "to go" : "ago"}`],
  tapForDays: "Tap for the days left",
  tapToOpen: "Tap to open",
  welcome: "Welcome",
  nameJoin: "and",
  musicOn: "Play quiet music",
  musicOff: "Turn the music off",
  floatLamp: "Float a lamp on the lake",
  floatLampHint: "Tap the water to float a lamp",
  printBirds: "Print the second pair of birds with the block",
  tapToPrint: "Tap to print",
  creditPaper: "Paper cuts traced from photographs by",
  creditFaces: "Faces cut out and recoloured from a photograph by",
  creditAnd: " and ",
};

const SI: Catalogue = {
  switchShort: "සිං",
  switchName: "සිංහල",
  pageTitle: "ඔබට ආරාධනයකි",
  close: "වසන්න",
  badge: { pending: "තවම පිළිතුරක් නැත", yes: "ඔබ පැමිණේ", maybe: "තවම නිශ්චිත නැත", no: "පැමිණිය නොහැක" },
  cta: { pending: "ඔබ පැමිණෙනවාද?", yes: "පැමිණේ · වෙනස් කරන්න", maybe: "නිශ්චිත නැත · වෙනස් කරන්න", no: "නොපැමිණේ · වෙනස් කරන්න" },
  willAttend: "ඔබ පැමිණෙනවාද?",
  answer: { yes: "ඔව්, අපි පැමිණෙමු", maybe: "තවම නිශ්චිත නැත", no: "පැමිණිය නොහැක" },
  confirmed: {
    yes: { title: "ඔබ පැමිණේ", detail: "ඔබ සමඟ මේ සතුට සමරන්නට අපි මඟ බලා සිටිමු." },
    maybe: { title: "තවම නිශ්චිත නැත", detail: "තීරණය කළ පසු අපට දන්වන්න." },
    no: { title: "පැමිණෙන්නේ නැත", detail: "ඔබ නොමැති අඩුව අපට දැනේවි. දැනුම් දීම ගැන ස්තූතියි." },
  },
  confirmedCount: (coming, seats) => `${seats}න් ${coming}ක්`,
  countBefore: (seats) => `ආසන ${seats}න්`,
  countAfter: () => "දෙනෙක්",
  howMany: "ඔබලාගෙන් කී දෙනෙක් පැමිණෙනවාද",
  oneFewer: "එක් අයෙකු අඩු කරන්න",
  oneMore: "එක් අයෙකු වැඩි කරන්න",
  saving: "සුරකිමින්",
  changeAnswer: "පිළිතුර වෙනස් කරන්න",
  replyFailed: () => "පිළිතුර සුරැකිය නොහැකි විය. මඳ වේලාවකින් නැවත උත්සාහ කරන්න.",
  beforeYouGo: "යන්නට පෙර",
  wouldLove: "ඔබට පැමිණිය හැකිදැයි දැනගන්නට කැමතියි.",
  notNow: "පසුව",
  moreInfo: "වැඩි විස්තර",
  theDetails: "විස්තර",
  tabs: { details: "විස්තර", schedule: "වැඩසටහන", contact: "අමතන්න" },
  countdownHere: "උත්සව දිනය එළඹ ඇත",
  today: "අද",
  daysToGo: () => ["තව දින", "යි"],
  when: "දිනය හා වේලාව",
  where: "ස්ථානය",
  venueDetails: { hall: "ශාලාව", address: "ලිපිනය", parking: "වාහන නැවතුම", directions: "මඟ පෙන්වීම", dressCode: "ඇඳුම", venuePhone: "දුරකථන" },
  yourTable: "ඔබේ මේසය",
  seeTable: "පිහිටි තැන බලන්න",
  followLine: "පිවිසුමේ සිට ඉර දිගේ යන්න.",
  followFromStairs: "පඩිපෙළේ සිට ඉර දිගේ යන්න.",
  lookForName: "පැමිණි විට මේ නම සොයන්න.",
  mapOf: (place) => `${place} දැක්වෙන සිතියම`,
  zoomIn: "විශාල කරන්න",
  zoomOut: "කුඩා කරන්න",
  openMaps: "Google Maps හි විවෘත කරන්න",
  secondVenue: "දෙවන ස්ථානය",
  getDirections: "දිශාවන්",
  addCalendar: "දින දර්ශනයට එක් කරන්න",
  questions: "උත්සවය පිළිබඳ විමසීම්",
  call: (name) => `${name} අමතන්න`,
  share: "ආරාධනාව බෙදාගන්න",
  shareText: (name) => (name ? `${name}, ඔබට ආරාධනයකි.` : "ඔබට ආරාධනයකි."),
  beginsAt: (place) => `${place} හිදී උත්සවය ඇරඹේ`,
  begins: "උත්සවය ඇරඹේ",
  ends: "උත්සවය නිමවේ",
  invited: "ආරාධිත",
  seats: (n) => `ආසන\u00a0${n}`,
  invitation: "ආරාධනා පත්‍රය",
  invitationFor: (name) => `${name} සඳහා ආරාධනා පත්‍රය`,
  greet: (name, age) => (age === "teen" ? `ආයුබෝවන් ${name},` : age === "elder" ? `ගෞරවනීය ${name},` : `ආදරණීය ${name},`),
  eventAt: (label, time) => [label, time ? `${time}ට` : ""].filter(Boolean).join(" "),
  range: () => [" සිට ", " දක්වා"],
  moreInSchedule: (n) => `වැඩසටහනේ තවත් ${n}ක්`,
  pendant: (days) => (days === 0 ? ["", "", "අද"] : days > 0 ? ["තව දින", `${days}`, ""] : ["දින", `${-days}`, "කට පෙර"]),
  daysLine: (days) => (days === 0 ? ["උත්සවය", "", "අදයි"] : days > 0 ? ["තව දින", `${days}`, "යි"] : ["දින", `${-days}`, "කට පෙර"]),
  tapForDays: "ඉතිරි දින බැලීමට තට්ටු කරන්න",
  tapToOpen: "විවෘත කිරීමට තට්ටු කරන්න",
  welcome: "සාදරයෙන් පිළිගනිමු",
  nameJoin: "සහ",
  musicOn: "මෘදු සංගීතයක් අසන්න",
  musicOff: "සංගීතය නවත්වන්න",
  floatLamp: "වැවේ පහනක් පා කරන්න",
  floatLampHint: "පහනක් පා කිරීමට දිය මත තට්ටු කරන්න",
  printBirds: "අච්චුවෙන් දෙවන පක්ෂි යුගල මුද්‍රණය කරන්න",
  tapToPrint: "මුද්‍රණය කිරීමට තට්ටු කරන්න",
  creditPaper: "කඩදාසි කැපුම් සඳහා යොදාගත් ඡායාරූප:",
  creditFaces: "මුහුණු සඳහා යොදාගෙන වර්ණ වෙනස් කළ ඡායාරූපය:",
  creditAnd: " සහ ",
};

export const CATALOGUE: Record<Locale, Catalogue> = { en: EN, si: SI };

/* ---- Dates and times: fixed tables, so every phone says the same thing ---- */
const SI_WEEKDAYS = ["ඉරිදා", "සඳුදා", "අඟහරුවාදා", "බදාදා", "බ්‍රහස්පතින්දා", "සිකුරාදා", "සෙනසුරාදා"];
const SI_MONTHS = ["ජනවාරි", "පෙබරවාරි", "මාර්තු", "අප්‍රේල්", "මැයි", "ජූනි", "ජූලි", "අගෝස්තු", "සැප්තැම්බර්", "ඔක්තෝබර්", "නොවැම්බර්", "දෙසැම්බර්"];

/** The date's words. English comes in capitals, as `cardDateParts` gives it; Sinhala has no case. */
export function datePartsFor(iso: string, locale: Locale) {
  const parts = cardDateParts(iso);
  if (locale === "en") return parts;
  const d = new Date(`${iso}T00:00:00Z`);
  return { ...parts, weekday: SI_WEEKDAYS[d.getUTCDay()]!, month: SI_MONTHS[d.getUTCMonth()]! };
}

/** "9:30 AM" in English; in Sinhala the marker leads: "පෙ.ව. 9:30". Times that are not a clock stay as typed. */
export function formatTimeFor(text: string, locale: Locale): string {
  const en = formatTime(text);
  if (locale === "en") return en;
  return en.replace(/\b(\d{1,2}:\d{2}) ([AP])M\b/g, (_m, clock: string, ap: string) => `${ap === "A" ? "පෙ.ව." : "ප.ව."}\u00a0${clock}`);
}

export function timeRangeFor(card: Pick<Card, "timeFrom" | "timeTo">, locale: Locale): string {
  const from = formatTimeFor(card.timeFrom, locale);
  const to = formatTimeFor(card.timeTo, locale);
  if (!from || !to) return from || to;
  const [between, end] = CATALOGUE[locale].range(from, to);
  return `${from}${between}${to}${end}`;
}

/* ---- The wording the editor offers, in formal wedding Sinhala ---- */
const SI_WORDING: Record<string, string> = {
  "WARMLY REQUEST THE HONOR OF YOUR PRESENCE": "ඔබගේ ගෞරවනීය සහභාගීත්වය ආදරයෙන් අපේක්ෂා කරමු",
  "JOYFULLY INVITE YOU": "ඔබට සතුටින් ආරාධනා කරමු",
  "REQUEST THE PLEASURE OF YOUR COMPANY": "පැමිණ අප සතුටු කරන මෙන් කාරුණිකව ඉල්ලා සිටිමු",
  "WARMLY INVITE YOU": "ඔබට ආදරයෙන් ආරාධනා කරමු",
  "ON THE OCCASION OF THE MARRIAGE OF THEIR CHILDREN": "තම දරුවන්ගේ විවාහ මංගල්‍යය නිමිත්තෙන්",
  "ON THE OCCASION OF THE MARRIAGE OF THEIR SON": "තම පුත්‍රයාගේ විවාහ මංගල්‍යය නිමිත්තෙන්",
  "ON THE OCCASION OF THE MARRIAGE OF THEIR DAUGHTER": "තම දියණියගේ විවාහ මංගල්‍යය නිමිත්තෙන්",
  "TO CELEBRATE THE WEDDING OF": "මේ යුවළගේ විවාහ මංගල්‍යය සැමරීමට",
  "INVITE YOU TO CELEBRATE": "සැමරීමට ඔබට ආරාධනා කරමු",
  "PLEASE JOIN US TO CELEBRATE": "අප සමඟ එක්ව සමරන්න",
  "A DAY OF CAKE AND GOOD COMPANY": "කේක් සහ සතුට බෙදාගන්නා දවසක්",
  "AT A BIRTHDAY PARTY": "උපන්දින සාදයකට",
  "TO CELEBRATE TOGETHER": "එක්ව සැමරීමට",
};
const SI_CONNECTORS: Record<string, string> = { "TOGETHER WITH": "සමඟ", AND: "සහ", WITH: "සමඟ" };

/**
 * The host block in the guest's language. `lines` are the request and the occasion in the order the
 * language says them: Sinhala names the occasion first and ends on the invitation.
 */
export function hostsFor(card: Card, locale: Locale) {
  const host = hostBlock(card);
  if (locale === "en") return { hosts: host.hosts, connector: host.connector, lines: `${host.request} ${host.occasion}`.trim() };
  const request = SI_WORDING[host.request.toUpperCase()];
  const occasion = SI_WORDING[host.occasion.toUpperCase()];
  return {
    hosts: host.hosts,
    connector: host.connector ? (SI_CONNECTORS[host.connector.toUpperCase()] ?? host.connector) : "",
    // Typed wording keeps the order the host wrote it in.
    lines: request && occasion ? `${occasion} ${request}` : `${request ?? host.request} ${occasion ?? host.occasion}`.trim(),
  };
}

/* ---- Sinhala letters, whatever language the page is in ---- */
const SINHALA = /[\u0D80-\u0DFF]/;

/** For names and other typed text: marks Sinhala, so it gets its face and room for its vowel signs. */
export const langOf = (text: string): "si" | undefined => (SINHALA.test(text) ? "si" : undefined);

const graphemes = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("si") : null;

/**
 * A word's length counted in Latin letters, which the designs size names by. A Sinhala letter with its
 * signs is one shape a good two times as wide as a Latin one.
 */
export function nameUnits(word: string): number {
  if (!SINHALA.test(word)) return word.length;
  const count = graphemes ? [...graphemes.segment(word)].length : word.replace(/[\u0DCA-\u0DF3\u200D]/g, "").length;
  return count * 2.3;
}

/* ---- The language of this visit ---- */
type LocaleState = { locale: Locale; setLocale: (locale: Locale) => void };
const LocaleContext = createContext<LocaleState>({ locale: "en", setLocale: () => {} });

const storeKey = () => `invite.lang:${window.location.pathname}`;

/** The page opens in the party's language; what the guest switches to is kept for the visit. */
export function withLocale(Page: ComponentType<GuestPageProps>) {
  return function LocalisedPage(props: GuestPageProps) {
    const saved: Locale = props.party.locale === "si" ? "si" : "en";
    const [picked, setPicked] = useState<Locale | null>(null);
    const locale = picked ?? saved;
    // A printed card and a preview stay in the language they were asked for.
    const live = !props.lite && !props.print;

    useEffect(() => {
      if (!live) return;
      try {
        const kept = sessionStorage.getItem(storeKey());
        if (kept === "en" || kept === "si") setPicked(kept);
      } catch {
        // storage can be blocked; the party's language is used
      }
    }, [live]);

    // Sheets are drawn outside the card, so the document carries the language too.
    useEffect(() => {
      const root = document.documentElement;
      const { lang } = root;
      const { title } = document;
      root.lang = locale;
      if (live && locale === "si") document.title = CATALOGUE.si.pageTitle;
      return () => {
        root.lang = lang;
        document.title = title;
      };
    }, [locale, live]);

    const setLocale = (next: Locale) => {
      setPicked(next);
      try {
        sessionStorage.setItem(storeKey(), next);
      } catch {
        // kept until the page is closed instead
      }
    };

    return (
      <LocaleContext.Provider value={{ locale, setLocale }}>
        <Page {...props} />
      </LocaleContext.Provider>
    );
  };
}

export function useCopy() {
  const { locale, setLocale } = useContext(LocaleContext);
  return { locale, setLocale, c: CATALOGUE[locale] };
}
