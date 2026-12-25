import { SethunThumb } from "../sethun/card";
import type { ThumbArtProps } from "../thumb-text";
import { FIELD } from "./art";

export function FieldThumb({ card }: ThumbArtProps) {
  return <SethunThumb card={card} design={FIELD} />;
}
