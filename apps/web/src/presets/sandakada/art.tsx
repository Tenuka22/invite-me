import "@fontsource/abhaya-libre/latin-500.css";
import "@fontsource/abhaya-libre/latin-700.css";
import "@fontsource/abhaya-libre/latin-800.css";

import { SceneCard, at } from "../scene";
import type { GuestPageProps } from "../types";
import { resolveLook } from "./config";
import { Moonstone } from "./stone";

/** Half of the stone rises over the foot of the card, larger than the card is wide. */
export const Threshold = () => (
  <div className="sc-at sk-stone" style={at(-75, 584, 540, 540)}>
    <Moonstone />
  </div>
);

/** The carved stone at the door, which two people step over together, and their names above it. */
export function SandakadaGuestPage(props: GuestPageProps) {
  return <SceneCard {...props} design={`sandakada sk-${resolveLook(props.card.look).paint}`} greeting="ආයුබෝවන්" joiner="&" back={<i className="sk-wall" />} art={<Threshold />} />;
}
