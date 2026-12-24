import "@fontsource/abhaya-libre/sinhala-400.css";
import "@fontsource/cinzel/latin-400.css";
import "@fontsource/cormorant-garamond/latin-300.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";

import { SceneCard } from "../scene";
import type { GuestPageProps } from "../types";
import { RanBack, RanScene } from "./scene";

/**
 * A Kandyan poruwa in antique gold on maroon lacquer. The makara arch settles over the hosts' names, the lamps
 * are lit, and a pair of hansa glide together and bow to each other.
 */
export function RanGuestPage(props: GuestPageProps) {
  return (
    <SceneCard
      {...props}
      design="ran"
      greeting="ආයුබෝවන්"
      joiner="&"
      back={<RanBack />}
      art={<RanScene />}
    />
  );
}
