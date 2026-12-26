import "@fontsource/petit-formal-script/latin-400.css";
import "@fontsource/petit-formal-script/latin-ext-400.css";
import "@fontsource/crimson-pro/latin-500.css";
import "@fontsource/crimson-pro/latin-ext-500.css";
import { BirthdayPoster } from "../birthday/card";
import type { ThumbArtProps } from "../thumb-text";
import { BowAround, BowMiddle } from "./parts";

export function BowThumb(props: ThumbArtProps) {
  return <BirthdayPoster {...props} design="bow" around={() => <BowAround />} middle={(parts) => <BowMiddle {...parts} />} />;
}
