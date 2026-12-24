import "@fontsource/abhaya-libre/sinhala-400.css";
import "@fontsource/cormorant-garamond/latin-300.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/jost/latin-400.css";
import "@fontsource/pinyon-script/latin-400.css";

import { SceneCard } from "../scene";
import type { GuestPageProps } from "../types";
import { NelumBack, NelumScene } from "./scene";

/** A lotus lake at dawn. The nelum opens on the water, rings spread under it and two butterflies come to it. */
export function NelumGuestPage(props: GuestPageProps) {
  return (
    <SceneCard
      {...props}
      design="nelum"
      greeting="මංගල ආරාධනා"
      joiner="and"
      dateStyle="numbers"
      back={<NelumBack />}
      art={<NelumScene />}
    />
  );
}
