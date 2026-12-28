import "@fontsource/eczar/latin-800.css";
import "@fontsource/gemunu-libre/latin-700.css";

import { SceneThumb } from "../scene";
import type { NameFace, ThumbArtProps } from "../thumb-text";
import { resolveLook } from "./config";
import { DumbaraBack, DumbaraScene } from "./scene";
import { WovenText } from "./weave";

const FACE: NameFace = { em: 0.6, boxCqw: 84, lineHeight: 1, zone: [0.17, 0.56], padCqw: 0 };

export function DumbaraThumb(props: ThumbArtProps) {
  return (
    <SceneThumb
      {...props}
      design={`dumbara dm-${resolveLook(props.card.look).dye}`}
      face={FACE}
      dateTop={0.6}
      joiner="&"
      drawName={(name, which) => <WovenText text={name} dye={which === 1 ? "r" : "k"} className="dm-name" />}
      back={<DumbaraBack />}
      art={<DumbaraScene />}
    />
  );
}
