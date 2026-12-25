import type { Music } from "@invite-me/api/invites/card";
import { Music2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { CATALOGUE } from "@/presets/copy";
import { type Playing, type Piece, startMusic } from "@/presets/music";

/**
 * The guest's own music switch, the same on every design. It only starts from this tap and stops
 * when the page is hidden, so a phone in a bag or a second tab never keeps playing.
 */
export function GuestMusic({ piece, locale }: { piece: Music; locale?: string }) {
  if (piece === "off") return null;
  return <MusicSwitch piece={piece} locale={locale} />;
}

function MusicSwitch({ piece, locale }: { piece: Piece; locale?: string }) {
  const playing = useRef<Playing | null>(null);
  const [on, setOn] = useState(false);
  const c = CATALOGUE[locale === "si" ? "si" : "en"];

  useEffect(() => {
    const hush = () => {
      if (!document.hidden) return;
      playing.current?.stop();
      playing.current = null;
      setOn(false);
    };
    document.addEventListener("visibilitychange", hush);
    return () => {
      document.removeEventListener("visibilitychange", hush);
      playing.current?.stop();
      playing.current = null;
    };
  }, []);

  const toggle = () => {
    if (playing.current) {
      playing.current.stop();
      playing.current = null;
      setOn(false);
    } else {
      playing.current = startMusic(piece);
      setOn(true);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? c.musicOff : c.musicOn}
      title={on ? c.musicOff : c.musicOn}
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid size-11 cursor-pointer place-items-center rounded-full bg-background/90 text-text outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
    >
      {on ? <VolumeX className="size-5" aria-hidden /> : <Music2 className="size-5" aria-hidden />}
    </button>
  );
}
