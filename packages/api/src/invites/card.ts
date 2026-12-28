import { z } from "zod";

import { isGoogleMapsUrl } from "./maps";

const line = (max: number) => z.string().max(max);

/** Who is named as inviting: both parents together, one parent, two families, a single host or family, or nobody. */
export const HOST_MODES = ["parents", "parent", "families", "host", "none"] as const;
export type HostMode = (typeof HOST_MODES)[number];

export const PRESETS = ["traditional-golden-caller", "dumbara", "sandakada", "mal-uyana", "beira-dusk", "ceylon-block-print", "sanni-tiles", "poppy-press", "palace-doors", "ran-poruwa", "nelum", "mayura-raathri", "field", "kite", "bloom", "handa", "jambu", "cheers", "papare", "podi-aliya", "ribbon-cake", "bow", "little-racer"] as const;
export type PresetId = (typeof PRESETS)[number];

/** Designs no longer offered. They stay in `PRESETS`, so invitations already made with one keep working. */
const RETIRED: readonly PresetId[] = ["ribbon-cake", "bow", "little-racer"];
/** The designs people can see and choose. */
export const OFFERED: readonly PresetId[] = PRESETS.filter((preset) => !RETIRED.includes(preset));

/** What a card celebrates. Every design belongs to exactly one, so a card never crosses from one to the other. */
export const OCCASIONS = ["wedding", "birthday"] as const;
export type Occasion = (typeof OCCASIONS)[number];

/** A new birthday design goes in `PRESETS` and here. */
const BIRTHDAY_PRESETS: readonly PresetId[] = ["jambu", "cheers", "papare", "podi-aliya", "ribbon-cake", "bow", "little-racer"];

export function occasionOf(card: { preset: PresetId }): Occasion {
  return BIRTHDAY_PRESETS.includes(card.preset) ? "birthday" : "wedding";
}

/** What the two people named on a card are to it. They are also the two roles someone managing it can take. */
export const ROLE_NAMES: Record<Occasion, readonly [string, string]> = { wedding: ["Bride", "Groom"], birthday: ["Birthday person", "Host"] };

export const presetsFor = (occasion: Occasion): PresetId[] => OFFERED.filter((preset) => occasionOf({ preset }) === occasion);

/** Who the day is for, as typed: the couple, or the one whose birthday it is. */
export function honourees(card: { preset: PresetId; name1: string; name2: string }): string[] {
  return occasionOf(card) === "birthday" ? [card.name1] : [card.name1, card.name2];
}

/** How the guest's cover opens. `own` is the way made for the design, and what a card without a choice gets. */
export const OPENINGS = ["own", "doors", "book", "lift", "envelope", "none"] as const;
export type Opening = (typeof OPENINGS)[number];

/** Calm background music a guest may switch on from the page; missing means off. */
export const MUSIC = ["off", "pads", "bells", "flute", "drums"] as const;
export type Music = (typeof MUSIC)[number];

/** Every field a card can hold. `cardSchema` adds the rules that depend on the occasion. */
export const cardFields = z.object({
  hostMode: z.enum(HOST_MODES).default("families"),
  hostLine1: line(80),
  connector: line(40),
  hostLine2: line(80),
  requestLine: line(120),
  occasionLine: line(160),
  name1: z.string().min(1).max(40),
  /** The second of the couple. Blank on a birthday card. */
  name2: line(40),
  /** The age being celebrated on a birthday card; left out when the host would rather not say. */
  age: z.number().int().min(1).max(130).optional(),
  /** ISO calendar date, `YYYY-MM-DD`. Month and weekday are derived from it. */
  date: z.iso.date(),
  timeFrom: line(20),
  timeTo: line(20),
  subEvents: z.array(z.object({ label: line(60), time: line(20) })).max(5),
  venueName: line(80),
  city: line(60),
  rsvpContacts: z.array(z.object({ name: line(40), phone: line(24) })).min(1).max(5),
  rules: line(400),
  /** Preset-defined appearance choices (option key to choice value). The preset validates them; the API only stores them. */
  look: z.record(z.string().max(32), z.string().max(32)).default({}),
  /** How the guest's cover opens; missing means the design's own default (`openingOf`). */
  opening: z.enum(OPENINGS).optional(),
  /** Background music the guest may switch on; missing means off. */
  music: z.enum(MUSIC).optional(),
  /** Which preset renders the guest page. */
  preset: z.enum(PRESETS).default("traditional-golden-caller"),
  /** Whether guests may switch to another design for themselves; it never changes what the host chose. */
  allowGuestDesign: z.boolean().default(true),
  /** The Google Maps link the host pasted, kept so guests can open it in Google Maps. */
  mapsUrl: z.string().max(500).default(""),
  /** Venue coordinates resolved from `mapsUrl`; null when no link or it could not be read. */
  venueGeo: z
    .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
    .nullable()
    .default(null),
  /** Optional venue details. Each is a line on the guest sheet; blank hides it. Defaults keep cards saved before these existed valid. */
  hall: line(80).default(""),
  address: line(160).default(""),
  parking: line(160).default(""),
  directions: line(300).default(""),
  dressCode: line(80).default(""),
  venuePhone: line(24).default(""),
  venue2Name: line(80).default(""),
  venue2City: line(60).default(""),
  venue2Time: line(40).default(""),
  venue2MapsUrl: z.string().max(500).default(""),
});

export const cardSchema = cardFields.superRefine((card, context) => {
  if (occasionOf(card) === "wedding" && !card.name2) context.addIssue({ code: "too_small", origin: "string", minimum: 1, inclusive: true, path: ["name2"], message: "Enter both names." });
});

export type Card = z.infer<typeof cardSchema>;

/** The opening a guest sees: the host's choice, or the design's own when the card has none. */
export function openingOf(card: Pick<Card, "opening">): Opening {
  return card.opening ?? "own";
}

/** The music a guest may switch on. Saved Beira Dusk cards with its old "offer music" look keep the same music. */
export function musicOf(card: Pick<Card, "preset" | "look" | "music">): Music {
  if (card.music) return card.music;
  return card.preset === "beira-dusk" && card.look.music === "offer" ? "pads" : "off";
}

/** Template copy from `docs/invite-v1-01.png`, used until the host edits. */
export const DEFAULT_CARD: Card = {
  hostMode: "families",
  hostLine1: "MR. KUMARA & MRS. SITHA PERERA",
  connector: "TOGETHER WITH",
  hostLine2: "MR. SUNIL & MRS. NIMALI SILVA",
  requestLine: "WARMLY REQUEST THE HONOR OF YOUR PRESENCE",
  occasionLine: "ON THE OCCASION OF THE MARRIAGE OF THEIR CHILDREN",
  name1: "BINURI",
  name2: "SAMEERA",
  date: "2026-01-24",
  timeFrom: "9.30 AM",
  timeTo: "2.30 PM",
  subEvents: [{ label: "PORUWA CEREMONY", time: "9.00 AM" }],
  venueName: "THE KINGSBURY",
  city: "COLOMBO",
  rsvpContacts: [{ name: "BINURI", phone: "077 1234 567" }],
  rules: "",
  look: {},
  preset: "traditional-golden-caller",
  allowGuestDesign: true,
  mapsUrl: "",
  venueGeo: null,
  hall: "",
  address: "",
  parking: "",
  directions: "",
  dressCode: "",
  venuePhone: "",
  venue2Name: "",
  venue2City: "",
  venue2Time: "",
  venue2MapsUrl: "",
};

/** What a new birthday card says until the host edits it. */
const BIRTHDAY_CARD: Partial<Card> = {
  hostMode: "parents",
  hostLine1: "MR. & MRS. PERERA",
  connector: "",
  hostLine2: "",
  requestLine: "INVITE YOU TO CELEBRATE",
  occasionLine: "",
  name1: "SENULI",
  name2: "",
  age: 5,
  timeFrom: "4.00 PM",
  timeTo: "7.00 PM",
  subEvents: [{ label: "CAKE CUTTING", time: "5.00 PM" }],
  rsvpContacts: [{ name: "NIMALI", phone: "077 1234 567" }],
};

/** Each birthday design is made for a time of life, so its sample says one that suits it. */
const EVENING: Partial<Card> = { hostMode: "none", requestLine: "PLEASE JOIN US TO CELEBRATE", timeFrom: "7.00 PM", timeTo: "11.00 PM", subEvents: [{ label: "CAKE CUTTING", time: "8.30 PM" }] };
const BIRTHDAY_SAMPLES: Partial<Record<PresetId, Partial<Card>>> = {
  jambu: { ...EVENING, name1: "THARUSHI", age: 25 },
  cheers: { ...EVENING, name1: "AMAYA", age: 30 },
  papare: { ...EVENING, name1: "KAVEESH", age: 21 },
  "ribbon-cake": { ...EVENING, name1: "KAVEESH", age: 21 },
  "podi-aliya": { name1: "DINUKA", age: 4 },
  "little-racer": { name1: "DINUKA", age: 4 },
};

/** The template a design starts from. */
export function defaultCard(preset: PresetId): Card {
  return { ...DEFAULT_CARD, ...(occasionOf({ preset }) === "birthday" ? { ...BIRTHDAY_CARD, ...BIRTHDAY_SAMPLES[preset] } : {}), preset };
}

/** The venue detail fields in the order the guest sheet shows them. */
export const VENUE_DETAIL_KEYS = ["hall", "address", "parking", "directions", "dressCode", "venuePhone"] as const;
export type VenueDetailKey = (typeof VENUE_DETAIL_KEYS)[number];

/** A card sent by a server a version behind this page has none of the newer fields, so they are read as blank. */
const said = (text: string | undefined) => tidyText(text ?? "");

/** The venue details the host filled in, tidied, blank ones left out. */
export function venueDetails(card: Card): { key: VenueDetailKey; value: string }[] {
  return VENUE_DETAIL_KEYS.map((key) => ({ key, value: said(card[key]) })).filter((detail) => detail.value !== "");
}

/** The fields that make up the optional second venue. */
export const SECOND_VENUE_KEYS = ["venue2Name", "venue2City", "venue2Time", "venue2MapsUrl"] as const;

/** The second venue the host added, tidied; null while every part is blank. */
export function secondVenue(card: Card): { name: string; city: string; time: string; mapsUrl: string } | null {
  const rawMapsUrl = said(card.venue2MapsUrl);
  // Only a Google Maps link reaches guests; any other text stays in the editor, which flags it.
  const venue = {
    name: said(card.venue2Name),
    city: said(card.venue2City),
    time: said(card.venue2Time),
    mapsUrl: isGoogleMapsUrl(rawMapsUrl) ? rawMapsUrl : "",
  };
  return venue.name || venue.city || venue.time || rawMapsUrl ? venue : null;
}

/** Month, day, weekday and year for the date line, in English and UTC so no timezone shifts it. */
export function cardDateParts(iso: string): { month: string; day: string; weekday: string; year: string } {
  const d = new Date(`${iso}T00:00:00Z`);
  return {
    month: d.toLocaleString("en-US", { month: "long", timeZone: "UTC" }).toUpperCase(),
    day: String(d.getUTCDate()),
    weekday: d.toLocaleString("en-US", { weekday: "long", timeZone: "UTC" }).toUpperCase(),
    year: String(d.getUTCFullYear()),
  };
}

/** Wording the editor offers, and the fallbacks used when a line is left blank. */
export const REQUEST_PHRASES = [
  "WARMLY REQUEST THE HONOR OF YOUR PRESENCE",
  "JOYFULLY INVITE YOU",
  "REQUEST THE PLEASURE OF YOUR COMPANY",
] as const;
export const BIRTHDAY_REQUEST_PHRASES = ["INVITE YOU TO CELEBRATE", "PLEASE JOIN US TO CELEBRATE", "WARMLY INVITE YOU", "JOYFULLY INVITE YOU"] as const;
export const BIRTHDAY_OCCASION_PHRASES = ["A DAY OF CAKE AND GOOD COMPANY", "AT A BIRTHDAY PARTY", "TO CELEBRATE TOGETHER"] as const;
export const OCCASION_PHRASES = [
  "ON THE OCCASION OF THE MARRIAGE OF THEIR CHILDREN",
  "ON THE OCCASION OF THE MARRIAGE OF THEIR SON",
  "ON THE OCCASION OF THE MARRIAGE OF THEIR DAUGHTER",
  "TO CELEBRATE THE WEDDING OF",
] as const;
export const CONNECTORS = ["TOGETHER WITH", "AND", "WITH"] as const;

/** Collapses runs of spaces and removes any before a comma, full stop, colon or semicolon: "Beach Resort , Weligama" becomes "Beach Resort, Weligama". */
export function tidyText(text: string): string {
  return text.replace(/\s+/g, " ").replace(/\s+([,.;:])/g, "$1").trim();
}

/** The one possessive form on every card: "Matheesha's", "James's"; in capitals, "MATHEESHA'S". */
export function possessive(name: string): string {
  const n = name.trim();
  return n === n.toUpperCase() ? `${n}'S` : `${n}'s`;
}

/** A name that lost its apostrophe before a family word ("MATHEESHAS PARENTS") gets it back. */
const LOST_APOSTROPHE = /\b(\p{L}*[aeiou])s(?=\s+(?:PARENTS?|FAMILY|FAMILIES|SON|DAUGHTER|MOTHER|FATHER|SISTER|BROTHER)\b)/giu;

/** Fixes copy a host typed on a card line: stray spaces, curly or missing possessive apostrophes. */
export function tidyHostLine(text: string): string {
  const straight = tidyText(text).replace(/[\u2018\u2019\u02bc]/g, "'");
  return straight.replace(LOST_APOSTROPHE, (_m, stem: string) => possessive(stem));
}

/**
 * The lines of the host block, ready to print. Blank lines are dropped, and a card with no host
 * (or one whose host lines are all blank) falls back to a wording that reads right without one.
 */
export function hostBlock(card: Pick<Card, "hostMode" | "hostLine1" | "hostLine2" | "connector" | "requestLine" | "occasionLine"> & { preset?: PresetId }) {
  const birthday = card.preset !== undefined && occasionOf({ preset: card.preset }) === "birthday";
  const one = tidyHostLine(card.hostLine1);
  const two = tidyHostLine(card.hostLine2);
  const names = card.hostMode === "none" ? [] : card.hostMode === "families" ? [one, two].filter(Boolean) : [one].filter(Boolean);
  const hosted = names.length > 0;
  return {
    hosts: names,
    connector: card.hostMode === "families" && names.length === 2 ? card.connector.trim() : "",
    request: card.requestLine.trim() || (birthday ? BIRTHDAY_REQUEST_PHRASES[0] : hosted ? REQUEST_PHRASES[0] : "WARMLY INVITE YOU"),
    // A birthday needs no occasion line: the name and the age say it.
    occasion: card.occasionLine.trim() || (birthday ? "" : hosted ? OCCASION_PHRASES[0] : OCCASION_PHRASES[3]),
  };
}

/** One time format everywhere: "9.28 pm", "9:28pm" and "9:28 P.M." all become "9:28 PM". Anything else is kept as typed. */
export function formatTime(text: string): string {
  return tidyText(text).replace(
    /\b(\d{1,2})(?:[.:](\d{2}))?\s*([ap])\.?m\b\.?/gi,
    (_m, h: string, min: string | undefined, ap: string) => `${Number(h)}:${min ?? "00"} ${ap.toUpperCase()}M`,
  );
}

/** "9:30 AM to 2:30 PM", or just the start when no end time is given. */
export function timeRange(card: Pick<Card, "timeFrom" | "timeTo">): string {
  return [formatTime(card.timeFrom), formatTime(card.timeTo)].filter(Boolean).join(" to ");
}

/** "Venue, City" as one line with no stray spaces; blank parts are dropped. */
export function joinPlace(...parts: string[]): string {
  return parts.map((p) => tidyText(p).replace(/[,\s]+$/, "")).filter(Boolean).join(", ");
}
