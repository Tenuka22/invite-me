import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/pinyon-script/latin-400.css";

import { SceneThumb } from "../scene";
import type { NameFace, ThumbArtProps } from "../thumb-text";
import { NelumBack, NelumScene } from "./scene";

const FACE: NameFace = { em: 0.46, boxCqw: 86, lineHeight: 1, zone: [0.08, 0.48], padCqw: 0 };

export function NelumThumb(props: ThumbArtProps) {
  return (
    <SceneThumb
      {...props}
      design="nelum"
      face={FACE}
      dateTop={0.51}
      joiner="&"
      back={<NelumBack />}
      art={<NelumScene />}
    />
  );
}
