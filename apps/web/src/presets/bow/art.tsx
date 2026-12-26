import "@fontsource/petit-formal-script/latin-400.css";
import "@fontsource/petit-formal-script/latin-ext-400.css";
import "@fontsource/crimson-pro/latin-500.css";
import "@fontsource/crimson-pro/latin-ext-500.css";
import { BirthdayCard } from "../birthday/card";
import type { GuestPageProps } from "../types";
import { BowAround, BowMiddle } from "./parts";

/** A scalloped card tied with a satin bow, and a cake with one candle for every year. */
export function BowGuestPage(props: GuestPageProps) {
  return <BirthdayCard {...props} design="bow" around={() => <BowAround />} middle={(parts) => <BowMiddle {...parts} />} />;
}
