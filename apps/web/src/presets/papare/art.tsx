import "@fontsource/rakkas/latin-400.css";
import "@fontsource/rakkas/latin-ext-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-ext-500.css";
import { BirthdayCard } from "../birthday/card";
import type { GuestPageProps } from "../types";
import { PapareAround } from "./parts";

/** A papare man blows his trumpet, so the whole street knows whose birthday it is. */
export function PapareGuestPage(props: GuestPageProps) {
  return <BirthdayCard {...props} design="papare" around={(parts) => <PapareAround {...parts} />} />;
}
