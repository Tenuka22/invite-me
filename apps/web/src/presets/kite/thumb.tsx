import type { ThumbArtProps } from "../thumb-text";
import { SethunThumb } from "../sethun/card";
import { KITE } from "./art";

export function KiteThumb({ card }: ThumbArtProps) {
  return <SethunThumb card={card} design={KITE} />;
}
