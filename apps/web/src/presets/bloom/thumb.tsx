import { SethunThumb } from "../sethun/card";
import type { ThumbArtProps } from "../thumb-text";
import { BLOOM } from "./art";

export function BloomThumb({ card }: ThumbArtProps) {
  return <SethunThumb card={card} design={BLOOM} />;
}

/** The card as it is before it is opened. */
export function BloomFront({ card }: Pick<ThumbArtProps, "card">) {
  return <SethunThumb card={card} design={BLOOM} closed />;
}
