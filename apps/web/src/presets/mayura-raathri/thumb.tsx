import "@fontsource/italiana/latin-400.css";
import "@fontsource/tenor-sans/latin-400.css";

import { SceneThumb } from "../scene";
import type { NameFace, ThumbArtProps } from "../thumb-text";
import { MayuraBack, MayuraScene } from "./scene";

const FACE: NameFace = { em: 0.6, boxCqw: 84, lineHeight: 1, zone: [0.2, 0.55], padCqw: 0 };

export function MayuraThumb(props: ThumbArtProps) {
  return (
    <SceneThumb
      {...props}
      design="mayura"
      face={FACE}
      dateTop={0.585}
      joiner="&"
      back={<MayuraBack />}
      art={<MayuraScene />}
    />
  );
}
