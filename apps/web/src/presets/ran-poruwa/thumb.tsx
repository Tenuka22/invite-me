import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/dm-serif-display/latin-ext-400.css";

import { SceneThumb } from "../scene";
import type { NameFace, ThumbArtProps } from "../thumb-text";
import { RanBack, RanScene } from "./scene";
import "./ran.css";

const FACE: NameFace = { em: 0.5, boxCqw: 88, lineHeight: 0.96, zone: [0.08, 0.42], padCqw: 0 };

export function RanThumb(props: ThumbArtProps) {
  return <SceneThumb {...props} design="ran" face={FACE} dateTop={0.46} joiner="&" back={<RanBack />} art={<RanScene />} />;
}
