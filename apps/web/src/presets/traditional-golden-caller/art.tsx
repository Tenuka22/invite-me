import "@fontsource/viaoda-libre/latin-400.css";
import "@fontsource/viaoda-libre/latin-ext-400.css";
import "@fontsource/abhaya-libre/latin-500.css";
import "@fontsource/abhaya-libre/latin-700.css";

import { SceneCard } from "../scene";
import type { GuestPageProps } from "../types";
import { coloursOf } from "./config";
import { GoldenScene, Hills } from "./scene";
import "./golden.css";

/** A Nilame and a Kandyan Lamissi, forehead to forehead before the hills, with their names above them. */
export function GoldenGuestPage(props: GuestPageProps) {
  return <SceneCard {...props} design={`golden ${coloursOf(props.card.look)}`} greeting="ආයුබෝවන්" joiner="&" back={<Hills />} art={<GoldenScene />} />;
}
