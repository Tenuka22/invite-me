import "@fontsource/viaoda-libre/latin-400.css";
import "@fontsource/viaoda-libre/latin-ext-400.css";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "@fontsource/jost/latin-ext-400.css";
import { BirthdayCard } from "../birthday/card";
import type { GuestPageProps } from "../types";
import { JambuAround } from "./parts";

/** Ripe jambu drop round a cream card, and lipstick kisses land wherever it is touched. */
export function JambuGuestPage(props: GuestPageProps) {
  return <BirthdayCard {...props} design="jambu" around={(parts) => <JambuAround {...parts} />} />;
}
