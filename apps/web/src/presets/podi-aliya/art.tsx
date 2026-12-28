import "@fontsource/shrikhand/latin-400.css";
import "@fontsource/shrikhand/latin-ext-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-ext-500.css";
import { BirthdayCard } from "../birthday/card";
import type { GuestPageProps } from "../types";
import { AliyaAround } from "./parts";

/** A baby elephant in his perahera cloth holds up how old they are on the tip of his trunk. */
export function AliyaGuestPage(props: GuestPageProps) {
  return <BirthdayCard {...props} design="podi-aliya" around={(parts) => <AliyaAround {...parts} />} />;
}
