import "@fontsource/viaoda-libre/latin-400.css";
import "@fontsource/viaoda-libre/latin-ext-400.css";

import { SceneThumb } from "../scene";
import type { NameFace, ThumbArtProps } from "../thumb-text";
import { coloursOf } from "./config";
import { GoldenScene, Hills } from "./scene";
import "./golden.css";

const FACE: NameFace = { em: 0.5, boxCqw: 88, lineHeight: 0.98, zone: [0.05, 0.37], padCqw: 0 };

export function GoldenThumb(props: ThumbArtProps) {
  return <SceneThumb {...props} design={`golden ${coloursOf(props.card.look)}`} face={FACE} dateTop={0.4} joiner="&" back={<Hills />} art={<GoldenScene />} />;
}
