import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-ext-400.css";
import "@fontsource/imperial-script/latin-400.css";
import "@fontsource/imperial-script/latin-ext-400.css";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "@fontsource/jost/latin-ext-400.css";
import { BirthdayPoster } from "../birthday/card";
import type { ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";
import { CheersAround } from "./parts";

export function CheersThumb(props: ThumbArtProps) {
  return <BirthdayPoster {...props} design="cheers" tone={`cheers-${resolveLook(props.card.look).palette}`} around={(parts) => <CheersAround {...parts} palette={resolveLook(props.card.look).palette} />} />;
}
