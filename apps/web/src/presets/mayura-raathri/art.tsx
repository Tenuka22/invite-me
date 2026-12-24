import "@fontsource/abhaya-libre/sinhala-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/italiana/latin-400.css";
import "@fontsource/tenor-sans/latin-400.css";

import { SceneCard } from "../scene";
import type { GuestPageProps } from "../types";
import { MayuraBack, MayuraScene } from "./scene";

/** A sapphire night with fireflies. Araliya sway at the top corners and a peacock opens his tail below the words. */
export function MayuraGuestPage(props: GuestPageProps) {
  return (
    <SceneCard
      {...props}
      design="mayura"
      greeting="ආයුබෝවන්"
      joiner="&"
      back={<MayuraBack />}
      art={<MayuraScene />}
    />
  );
}
