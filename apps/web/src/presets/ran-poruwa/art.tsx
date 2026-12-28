import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/dm-serif-display/latin-ext-400.css";
import "@fontsource/abhaya-libre/latin-500.css";
import "@fontsource/abhaya-libre/latin-700.css";

import { SceneCard } from "../scene";
import type { GuestPageProps } from "../types";
import { RanBack, RanScene } from "./scene";
import "./ran.css";

/** The moment on the poruwa: two little fingers tied, and water poured over them from a golden kendi. */
export function RanGuestPage(props: GuestPageProps) {
  return <SceneCard {...props} design="ran" greeting="ආයුබෝවන්" joiner="&" back={<RanBack />} art={<RanScene />} />;
}
