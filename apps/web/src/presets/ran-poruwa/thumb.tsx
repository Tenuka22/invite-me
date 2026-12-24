import "@fontsource/cormorant-garamond/latin-300.css";
import "@fontsource/cormorant-garamond/latin-500.css";

import { SceneThumb } from "../scene";
import type { NameFace, ThumbArtProps } from "../thumb-text";
import { RanBack, RanScene } from "./scene";

const FACE: NameFace = { em: 0.48, boxCqw: 84, lineHeight: 0.95, zone: [0.36, 0.66], padCqw: 0 };

export function RanThumb(props: ThumbArtProps) {
  return (
    <SceneThumb
      {...props}
      design="ran"
      face={FACE}
      dateTop={0.69}
      joiner="&"
      back={<RanBack />}
      art={<RanScene />}
    />
  );
}
