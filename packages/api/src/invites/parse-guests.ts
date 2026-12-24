import { MAX_GROUP_SEATS } from "./party";

export type ParsedGuest = { displayName: string; seats: number; problem?: string; onList?: boolean };

const MAX_NAME = 80;
const key = (name: string) => name.toLowerCase().replace(/\s+/g, " ");
/** "&", "and", and the two Sinhala words for "and". */
const JOINED = /\s(?:&|and|සහ|හා)\s/i;
const BARE_TITLE = /^(mr|mrs|ms|miss|dr|prof|rev)\.?$/i;

export const isFamily = (name: string) => /\bfamily\b|පවුල/i.test(name);

/** The two people in "Kasun & Dilini", or null when a name isn't two people. "Mr & Mrs Perera" share the surname. */
export function coupleNames(displayName: string): [string, string] | null {
  const [first, second, ...more] = displayName.split(JOINED).map((part) => part.trim());
  if (!first || !second || more.length > 0 || isFamily(displayName)) return null;
  if (!BARE_TITLE.test(first)) return [first, second];
  const [title = "", ...rest] = second.split(/\s+/);
  return [[first, ...(BARE_TITLE.test(title) ? rest : [title, ...rest])].join(" "), second];
}

/**
 * Reads a pasted guest list, one guest per line. A number at the end is the seats, so "Silva family, 4",
 * "Silva family 4" and two spreadsheet columns all work. Without one, "Kasun & Dilini" is two people and
 * a single name is one; a family has to say how many.
 */
export function parseGuests(text: string, existing: readonly string[] = []): ParsedGuest[] {
  const listed = new Set(existing.map(key));
  const guests: ParsedGuest[] = [];
  for (const line of text.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean) continue;
    const numbered = /^(.*?)[\s,;:(-]+(\d+)\s*(?:seats?|people|pax)?\)?$/i.exec(clean);
    const displayName = (numbered?.[1] ?? clean).replace(/[\s,;:]+$/, "").replace(/\s+/g, " ");
    const seats = numbered ? Number(numbered[2]) : JOINED.test(displayName) ? 2 : 1;
    let problem: string | undefined;
    if (!displayName) problem = "Add a name before the number.";
    else if (displayName.length > MAX_NAME) problem = `Shorten the name to ${MAX_NAME} characters.`;
    else if (!numbered && isFamily(displayName)) problem = "Add how many seats, like “4”.";
    else if (seats < 1 || seats > MAX_GROUP_SEATS) problem = `Seats must be 1 to ${MAX_GROUP_SEATS}.`;
    const onList = listed.has(key(displayName));
    listed.add(key(displayName));
    guests.push({ displayName: displayName || clean, seats, ...(problem ? { problem } : {}), ...(onList ? { onList } : {}) });
  }
  return guests;
}
