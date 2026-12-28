import "@fontsource/rakkas/latin-400.css";
import "@fontsource/rakkas/latin-ext-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-ext-500.css";
import { BirthdayCard } from "../birthday/card";
import type { GuestPageProps } from "../types";
import { RibbonAround } from "./parts";

/** The ribbon cake of every birthday at home, with the age for candles. */
export function RibbonGuestPage(props: GuestPageProps) {
  return <BirthdayCard {...props} design="ribbon-cake" around={(parts) => <RibbonAround {...parts} />} />;
}
