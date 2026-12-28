import type { ThumbArtProps } from "../thumb-text";
import { SethunThumb } from "../sethun/card";
import { KITE } from "./art";

export function KiteThumb({ card }: ThumbArtProps) {
  return <SethunThumb card={card} design={KITE} />;
}

/** The card as it is before it is opened. */
export function KiteFront({ card }: Pick<ThumbArtProps, "card">) {
  return <SethunThumb card={card} design={KITE} closed />;
}
