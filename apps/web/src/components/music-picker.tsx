import type { Music } from "@invite-me/api/invites/card";
import { cn } from "@invite-me/ui/lib/utils";
import { Check, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { type Piece, type Playing, startMusic } from "@/presets/music";

const CHOICES: readonly { value: Music; label: string }[] = [
  { value: "off", label: "No music" },
  { value: "pads", label: "Soft pads" },
  { value: "bells", label: "Temple bells" },
  { value: "flute", label: "Flute" },
  { value: "drums", label: "Drums" },
];

/** The music guests can switch on. Each piece can be heard here first; only one plays at a time. */
export function MusicPicker({ value, onChange, className }: { value: Music; onChange: (music: Music) => void; className?: string }) {
  const [playing, setPlaying] = useState<Piece | null>(null);
  const handle = useRef<Playing | null>(null);
  useEffect(
    () => () => {
      handle.current?.stop();
      handle.current = null;
    },
    [],
  );

  const listen = (piece: Piece) => {
    handle.current?.stop();
    handle.current = null;
    if (playing === piece) {
      setPlaying(null);
      return;
    }
    handle.current = startMusic(piece);
    setPlaying(piece);
  };

  return (
    <div className={cn("grid gap-3", className)}>
      <div className="grid gap-1">
        <p className="text-label font-semibold text-text">Music</p>
        <p className="text-label text-text-muted">Guests can switch it on themselves. It never plays on its own.</p>
      </div>
      <ul className="grid gap-1">
        {CHOICES.map(({ value: option, label }) => {
          const picked = value === option;
          return (
            <li key={option} className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={picked}
                onClick={() => onChange(option)}
                className={cn(
                  "flex min-h-11 flex-1 items-center justify-between gap-3 rounded-md px-3 text-left text-body outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                  picked ? "bg-sunken font-semibold text-text" : "text-text-muted hover:text-text",
                )}
              >
                {label}
                {picked ? <Check className="size-4 shrink-0" aria-hidden /> : null}
              </button>
              {option !== "off" ? (
                <button
                  type="button"
                  onClick={() => listen(option)}
                  aria-label={`${playing === option ? "Stop" : "Play"} ${label}`}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-text outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                >
                  {playing === option ? <Square className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
