import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-ext-400.css";
import "@fontsource/imperial-script/latin-400.css";
import "@fontsource/imperial-script/latin-ext-400.css";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "@fontsource/jost/latin-ext-400.css";
import { BirthdayCard } from "../birthday/card";
import type { GuestPageProps } from "../types";
import { resolveLook } from "./config";
import { CheersAround } from "./parts";

/** Hands drawn in one ink come in from every side and raise a glass, a teacup or a king coconut. */
export function CheersGuestPage(props: GuestPageProps) {
  return <BirthdayCard {...props} design="cheers" tone={`cheers-${resolveLook(props.card.look).palette}`} around={(parts) => <CheersAround {...parts} palette={resolveLook(props.card.look).palette} />} />;
}
