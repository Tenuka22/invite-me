import "@fontsource/rakkas/latin-400.css";
import "@fontsource/rakkas/latin-ext-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-ext-500.css";
import { BirthdayPoster } from "../birthday/card";
import type { ThumbArtProps } from "../thumb-text";
import { PapareAround } from "./parts";

export function PapareThumb(props: ThumbArtProps) {
  return <BirthdayPoster {...props} design="papare" around={(parts) => <PapareAround {...parts} />} />;
}
