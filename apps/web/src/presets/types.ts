import type { Card } from "@invite-me/api/invites/card";
import type { TablePlace } from "@invite-me/api/invites/hall";
import type { AgeGroup } from "@invite-me/api/invites/party";
import type { ComponentType } from "react";

import type { LookOption } from "./look";

export type RsvpAnswer = "yes" | "maybe" | "no";

/** What a guest page knows about the party it is addressed to. */
export type GuestPartyView = {
  displayName: string;
  ageGroup: AgeGroup | null;
  seats: number;
  seatLabel: string | null;
  /** Where that table stands, once the host has set it out. */
  table?: TablePlace | null;
  rules: string | null;
  /** The language the page opens in; "en" when left out. */
  locale?: string;
};

export type GuestPageProps = {
  card: Card;
  party: GuestPartyView;
  /** Current reply: pending, yes, maybe or no. */
  answer: string;
  /** The reply being saved, while the request is in flight. */
  pending?: RsvpAnswer;
  onAnswer: (status: RsvpAnswer, headCount: number) => void;
  /**
   * Light version for previews: no map, music or motion, so it paints fast.
   * The full version is the same page without this flag.
   */
  lite?: boolean;
  /** Printed copy: no buttons, and an empty "Invited" line when no guest is chosen. */
  print?: boolean;
  /**
   * Plays the opening without waiting for the guest's tap. The design catalogue asks for it, so a design whose card
   * opens on a tap is seen moving there. Designs that always play their opening ignore it.
   */
  autoplay?: boolean;
  /** The last reply's error message (for example a rate limit), shown in the RSVP sheet. */
  answerError?: string | null;
  /**
   * Reads the answer as it is saved now. Only a guest's own link gives this, and it turns on the reminder
   * to answer before leaving.
   */
  latestAnswer?: () => Promise<string>;
};

export type Preset = {
  name: string;
  /** Who built the design. */
  maker: { name: string; url: string; /** Their Instagram handle, shown beside the name. */ handle?: string };
  /** One line for the host choosing a design. */
  blurb: string;
  lookOptions: readonly LookOption[];
  /**
   * Whether the design has letters for the couple's names. A design that answers no is not offered for that
   * couple: the browser would set the names in another face and break the design. Every name works when left out.
   */
  supports?: (names: { name1: string; name2: string }) => boolean;
  /** One single-screen card per orientation: portrait is centred, landscape is split left and right. */
  GuestPage: ComponentType<GuestPageProps>;
};
