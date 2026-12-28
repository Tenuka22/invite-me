import "@fontsource/abhaya-libre/sinhala-400.css";
import "@fontsource/crimson-pro/latin-300.css";
import "@fontsource/crimson-pro/latin-500.css";
import "@fontsource/crimson-pro/latin-500-italic.css";
import "@fontsource/pinyon-script/latin-400.css";

import { SceneCard } from "../scene";
import type { GuestPageProps } from "../types";
import { MalBack, MalScene } from "./scene";

/** A garden of cut paper through a stone doorway. Its sheets come in one behind another, then the couple. Their names are on the sky. */
export function MalGuestPage(props: GuestPageProps) {
  return <SceneCard {...props} design="mal" greeting="මංගල ආරාධනා" joiner="&" back={<MalBack />} art={<MalScene />} />;
}
