import "@fontsource/shrikhand/latin-400.css";
import "@fontsource/shrikhand/latin-ext-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-800.css";
import "@fontsource/barlow/latin-ext-500.css";
import { BirthdayCard } from "../birthday/card";
import type { GuestPageProps } from "../types";
import { LittleRacerAround, LittleRacerMiddle } from "./parts";

/** One small old car with a surfboard on its roof drives in, pulling a balloon with the age on it. */
export function LittleRacerGuestPage(props: GuestPageProps) {
  return <BirthdayCard {...props} design="little-racer" around={() => <LittleRacerAround />} middle={(parts) => <LittleRacerMiddle {...parts} />} />;
}
