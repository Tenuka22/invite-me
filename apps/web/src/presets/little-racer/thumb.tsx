import "@fontsource/shrikhand/latin-400.css";
import "@fontsource/shrikhand/latin-ext-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-800.css";
import "@fontsource/barlow/latin-ext-500.css";
import { BirthdayPoster } from "../birthday/card";
import type { ThumbArtProps } from "../thumb-text";
import { LittleRacerAround, LittleRacerMiddle } from "./parts";

export function LittleRacerThumb(props: ThumbArtProps) {
  return <BirthdayPoster {...props} design="little-racer" around={() => <LittleRacerAround />} middle={(parts) => <LittleRacerMiddle {...parts} />} />;
}
