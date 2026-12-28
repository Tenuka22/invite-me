import "@fontsource/shrikhand/latin-400.css";
import "@fontsource/shrikhand/latin-ext-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-ext-500.css";
import { BirthdayPoster } from "../birthday/card";
import type { ThumbArtProps } from "../thumb-text";
import { AliyaAround } from "./parts";

export function AliyaThumb(props: ThumbArtProps) {
  return <BirthdayPoster {...props} design="podi-aliya" around={(parts) => <AliyaAround {...parts} />} />;
}
