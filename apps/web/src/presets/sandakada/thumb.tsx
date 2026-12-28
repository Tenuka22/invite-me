import "@fontsource/abhaya-libre/latin-700.css";
import "@fontsource/abhaya-libre/latin-800.css";

import { SceneThumb } from "../scene";
import type { NameFace, ThumbArtProps } from "../thumb-text";
import { Threshold } from "./art";
import { resolveLook } from "./config";

const FACE: NameFace = { em: 0.5, boxCqw: 88, lineHeight: 0.86, zone: [0.07, 0.44], padCqw: 0 };

export function SandakadaThumb(props: ThumbArtProps) {
  return <SceneThumb {...props} design={`sandakada sk-${resolveLook(props.card.look).paint}`} face={FACE} dateTop={0.48} joiner="&" back={<i className="sk-wall" />} art={<Threshold />} />;
}
