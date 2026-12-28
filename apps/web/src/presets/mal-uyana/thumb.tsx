import "@fontsource/crimson-pro/latin-500.css";
import "@fontsource/pinyon-script/latin-400.css";

import { SceneThumb } from "../scene";
import type { NameFace, ThumbArtProps } from "../thumb-text";
import { MalBack, MalScene } from "./scene";

const FACE: NameFace = { em: 0.46, boxCqw: 66, lineHeight: 1, zone: [0.15, 0.42], padCqw: 6 };

export function MalThumb(props: ThumbArtProps) {
  return <SceneThumb {...props} design="mal" face={FACE} dateTop={0.47} joiner="&" back={<MalBack />} art={<MalScene />} />;
}
