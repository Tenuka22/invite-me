import { describe, expect, test } from "bun:test";

import { type Card, cardSchema, DEFAULT_CARD, formatTime, hostBlock, joinPlace, musicOf, openingOf, possessive, secondVenue, timeRange, venueDetails } from "./card";

describe("card copy", () => {
  test("one time format, ranges read 'to'", () => {
    expect(formatTime("9.28 pm")).toBe("9:28 PM");
    expect(formatTime("9:28pm")).toBe("9:28 PM");
    expect(formatTime("9 AM")).toBe("9:00 AM");
    expect(timeRange({ timeFrom: "9.28 PM", timeTo: "1.28 AM" })).toBe("9:28 PM to 1:28 AM");
    expect(timeRange({ timeFrom: "9.30 AM", timeTo: "" })).toBe("9:30 AM");
  });

  test("possessives use 's", () => {
    expect(possessive("Matheesha")).toBe("Matheesha's");
    expect(possessive("James")).toBe("James's");
    expect(possessive("SADANI")).toBe("SADANI'S");
  });

  test("a lost apostrophe is put back on host lines", () => {
    const base = { hostMode: "parents", hostLine2: "", connector: "", requestLine: "", occasionLine: "" } as const;
    expect(hostBlock({ ...base, hostLine1: "AMMA PAPA SADANI'S MATHEESHAS PARENTS" }).hosts[0]).toBe("AMMA PAPA SADANI'S MATHEESHA'S PARENTS");
    expect(hostBlock({ ...base, hostLine1: "Mr. & Mrs. Perera" }).hosts[0]).toBe("Mr. & Mrs. Perera");
  });

  test("no stray space before a comma", () => {
    expect(joinPlace("Beach Resort ", "Weligama")).toBe("Beach Resort, Weligama");
    expect(joinPlace("Beach Resort , ", " Weligama")).toBe("Beach Resort, Weligama");
  });
});

describe("second venue", () => {
  test("a card saved before it existed parses with no second venue", () => {
    const { venue2Name: _n, venue2City: _c, venue2Time: _t, venue2MapsUrl: _m, ...older } = DEFAULT_CARD;
    const parsed = cardSchema.parse(older);
    expect(secondVenue(parsed)).toBeNull();
  });

  test("the name is limited to 80 characters", () => {
    expect(cardSchema.safeParse({ ...DEFAULT_CARD, venue2Name: "a".repeat(81) }).success).toBe(false);
    expect(cardSchema.safeParse({ ...DEFAULT_CARD, venue2Name: "a".repeat(80) }).success).toBe(true);
  });

  test("it shows once any part is filled, and blank parts come back empty", () => {
    expect(secondVenue({ ...DEFAULT_CARD, venue2City: "Negombo" })).toEqual({ name: "", city: "Negombo", time: "", mapsUrl: "" });
  });
});

describe("opening and music", () => {
  test("an old card without them still parses, and falls back to the design's own opening", () => {
    const parsed = cardSchema.parse(DEFAULT_CARD);
    expect(parsed.opening).toBeUndefined();
    expect(parsed.music).toBeUndefined();
    expect(openingOf({ preset: "palace-doors", opening: undefined })).toBe("doors");
    expect(openingOf({ preset: "nelum", opening: undefined })).toBe("lift");
  });

  test("a host's opening wins over the design's default", () => {
    expect(openingOf({ preset: "palace-doors", opening: "none" })).toBe("none");
  });

  test("unknown openings and music are refused", () => {
    expect(cardSchema.safeParse({ ...DEFAULT_CARD, opening: "curtain" }).success).toBe(false);
    expect(cardSchema.safeParse({ ...DEFAULT_CARD, music: "techno" }).success).toBe(false);
    expect(cardSchema.safeParse({ ...DEFAULT_CARD, opening: "book", music: "pads" }).success).toBe(true);
  });

  test("music is off unless chosen, and Beira's old offer keeps its music", () => {
    expect(musicOf({ preset: "field", look: {}, music: undefined })).toBe("off");
    expect(musicOf({ preset: "beira-dusk", look: { music: "offer" }, music: undefined })).toBe("pads");
    expect(musicOf({ preset: "beira-dusk", look: { music: "off" }, music: undefined })).toBe("off");
    expect(musicOf({ preset: "beira-dusk", look: { music: "offer" }, music: "flute" })).toBe("flute");
  });
});

describe("venue details", () => {
  test("a card saved before these fields existed still parses, with them blank", () => {
    const { hall: _hall, address: _address, parking: _parking, directions: _directions, dressCode: _dressCode, venuePhone: _venuePhone, ...older } = DEFAULT_CARD;
    const parsed = cardSchema.parse(older);
    expect([parsed.hall, parsed.address, parsed.parking, parsed.directions, parsed.dressCode, parsed.venuePhone]).toEqual(["", "", "", "", "", ""]);
  });

  test("directions are long, the hall name is short", () => {
    expect(cardSchema.safeParse({ ...DEFAULT_CARD, directions: "x".repeat(300) }).success).toBe(true);
    expect(cardSchema.safeParse({ ...DEFAULT_CARD, directions: "x".repeat(301) }).success).toBe(false);
    expect(cardSchema.safeParse({ ...DEFAULT_CARD, hall: "x".repeat(81) }).success).toBe(false);
  });
});

test("a card from before the venue details existed reads as having none", () => {
  const { venue2Name: _a, venue2City: _b, venue2Time: _c, venue2MapsUrl: _d, hall: _e, parking: _f, ...old } = DEFAULT_CARD;
  expect(secondVenue(old as Card)).toBeNull();
  expect(venueDetails(old as Card)).toEqual([]);
});
