import "@fontsource/viaoda-libre/latin-400.css";
import "@fontsource/viaoda-libre/latin-ext-400.css";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "@fontsource/jost/latin-ext-400.css";
import { BirthdayPoster } from "../birthday/card";
import type { ThumbArtProps } from "../thumb-text";
import { JambuAround } from "./parts";

export function JambuThumb(props: ThumbArtProps) {
  return <BirthdayPoster {...props} design="jambu" around={(parts) => <JambuAround {...parts} />} />;
}
