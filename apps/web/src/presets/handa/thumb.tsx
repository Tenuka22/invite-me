import { SethunThumb } from "../sethun/card";
import type { ThumbArtProps } from "../thumb-text";
import { HANDA } from "./art";

export function HandaThumb({ card }: ThumbArtProps) {
  return <SethunThumb card={card} design={HANDA} />;
}
