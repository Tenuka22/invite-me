import { SethunThumb } from "../sethun/card";
import type { ThumbArtProps } from "../thumb-text";
import { FIELD } from "./art";

export function FieldThumb({ card }: ThumbArtProps) {
  return <SethunThumb card={card} design={FIELD} />;
}

/** The names tied with a bow, as the card is before it is opened. */
export function FieldFront({ card }: Pick<ThumbArtProps, "card">) {
  return <SethunThumb card={card} design={FIELD} closed />;
}
