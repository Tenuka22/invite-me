import { parseHall, placeHall, placeOf } from "@invite-me/api/invites/hall";
import { defaultCard, occasionOf, type PresetId } from "@invite-me/api/invites/card";

/** Sample content for previews, labelled as such: a future date so the countdown runs, and a Colombo pin for the map. */
export function sampleCard(preset: PresetId, look: Record<string, string> = {}) {
  return {
    ...defaultCard(preset),
    look,
    hostLine1: "Mr. & Mrs. Perera",
    ...(occasionOf({ preset }) === "wedding" ? { hostLine2: "Mr. & Mrs. Silva" } : {}),
    date: "2027-01-23",
    mapsUrl: "https://maps.google.com/?q=6.9295,79.8433",
    venueGeo: { lat: 6.9295, lng: 79.8433 },
  };
}

/** The card with nobody chosen: no greeting, no seats, and a blank write-on line when printed. */
export const NO_GUEST = {
  displayName: "",
  ageGroup: null,
  seats: 0,
  seatLabel: null,
  rules: null,
  locale: "en",
} as const;

/** A made-up hall, so "your table" has a plan to show. */
const SAMPLE_HALL = placeHall({ floors: parseHall(null).floors, tables: Array.from({ length: 14 }, (_, i) => ({ id: `${i}`, label: `Table ${i + 1}`, seats: 10, shape: "round" as const })) });

export const SAMPLE_PARTY = {
  displayName: "Silva Family",
  ageGroup: "family",
  seats: 4,
  seatLabel: "Table 7",
  table: placeOf(SAMPLE_HALL, "Table 7"),
  rules: "Please arrive by 9.00 AM",
  locale: "en",
} as const;
