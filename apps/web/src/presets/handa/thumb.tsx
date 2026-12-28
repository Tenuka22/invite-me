import { SethunThumb } from "../sethun/card";
import type { ThumbArtProps } from "../thumb-text";
import { HANDA } from "./art";

export function HandaThumb({ card }: ThumbArtProps) {
  return <SethunThumb card={card} design={HANDA} />;
}

/** The card as it is before it is opened. */
export function HandaFront({ card }: Pick<ThumbArtProps, "card">) {
  return <SethunThumb card={card} design={HANDA} closed />;
}
