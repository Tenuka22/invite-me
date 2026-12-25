import { SethunThumb } from "../sethun/card";
import type { ThumbArtProps } from "../thumb-text";
import { BLOOM } from "./art";

export function BloomThumb({ card }: ThumbArtProps) {
  return <SethunThumb card={card} design={BLOOM} />;
}
