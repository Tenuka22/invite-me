import "@fontsource/eczar/latin-600.css";
import "@fontsource/eczar/latin-800.css";
import "@fontsource/gemunu-libre/latin-500.css";
import "@fontsource/gemunu-libre/latin-700.css";

import { SceneCard } from "../scene";
import type { GuestPageProps } from "../types";
import { resolveLook } from "./config";
import { DumbaraBack, DumbaraScene } from "./scene";
import { WovenText } from "./weave";

/** Two people's threads in one cloth: her name is woven in one colour, his in the other, and they cross in between. */
export function DumbaraGuestPage(props: GuestPageProps) {
  return (
    <SceneCard
      {...props}
      design={`dumbara dm-${resolveLook(props.card.look).dye}`}
      greeting="ආදරයෙන් ආරාධනා"
      joiner="&"
      drawName={(name, which) => <WovenText text={name} dye={which === 1 ? "r" : "k"} className="dm-name" />}
      back={<DumbaraBack />}
      art={<DumbaraScene />}
    />
  );
}
