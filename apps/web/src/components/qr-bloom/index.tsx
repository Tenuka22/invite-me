import type { Card } from "@invite-me/api/invites/card";
import { Skeleton } from "@invite-me/ui/components";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type Art, type Code, LASTS, SIDE, codeOf, drawBouquet, drawCode, loadArt } from "./bouquet";
import { type QrTheme, qrTheme } from "./theme";

/** The code of a link in the colours of its card. `ready` once it can be drawn. */
export function useQrBloom(link: string, card: Card | undefined) {
  const code = useMemo(() => codeOf(link), [link]);
  const theme = useMemo(() => (card ? qrTheme(card) : null), [card]);
  const [art, setArt] = useState<{ theme: QrTheme; art: Art } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!theme) return;
    let alive = true;
    loadArt(theme).then(
      (loaded) => alive && setArt({ theme, art: loaded }),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [theme]);
  return { code, theme, failed, art: art?.theme === theme ? (art?.art ?? null) : null };
}
export type Bloom = ReturnType<typeof useQrBloom>;

/** The bouquet, which turns into the code by itself. A press plays it again. */
export function QrBloom({ bloom: { code, theme, art }, label }: { bloom: Bloom; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const play = useCallback(() => {
    const paint = canvas.current?.getContext("2d");
    if (!paint || !art || !theme) return;
    cancelAnimationFrame(frame.current);
    const scale = canvas.current!.width / SIDE;
    paint.setTransform(scale, 0, 0, scale, 0, 0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return drawCode(paint, code, art, theme);
    const began = performance.now();
    const step = (now: number) => {
      const at = Math.max(0, now - began) / 1000;
      drawBouquet(paint, code, art, theme, at);
      if (at < LASTS) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [code, art, theme]);
  useEffect(() => {
    play();
    return () => cancelAnimationFrame(frame.current);
  }, [play]);
  if (!art) return <Skeleton className="aspect-square w-full rounded-lg" />;
  return (
    <button type="button" onClick={play} title="Play it again" aria-label={`${label}. Press to play the bouquet again.`} className="block w-full cursor-pointer overflow-hidden rounded-lg outline-current outline-offset-4">
      <canvas ref={canvas} width={720} height={720} className="block aspect-square w-full" />
    </button>
  );
}

/** Saves the code on a card of its own, big enough to print. */
export function saveCode(code: Code, art: Art, theme: QrTheme, { title, date, guest }: { title: string; date: string; guest: string }) {
  const [w, h, margin] = [1200, 1600, 120];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const paint = canvas.getContext("2d")!;
  paint.fillStyle = theme.field;
  paint.fillRect(0, 0, w, h);
  const words = (text: string, y: number, size: number, weight: number) => {
    paint.fillStyle = theme.onField;
    paint.textAlign = "center";
    for (let px = size; ; px -= 2) {
      paint.font = `${weight} ${px}px "Anek Latin Variable", "Noto Sans Sinhala Variable", sans-serif`;
      if (paint.measureText(text).width <= w - 2 * margin || px < 24) break;
    }
    paint.fillText(text, w / 2, y);
  };
  words(title, 170, 92, 650);
  words(date, 236, 42, 450);
  const side = w - 2 * margin;
  paint.save();
  paint.beginPath();
  paint.roundRect(margin, 300, side, side, 44);
  paint.clip();
  paint.translate(margin, 300);
  paint.scale(side / SIDE, side / SIDE);
  drawCode(paint, code, art, theme);
  paint.restore();
  words(`For ${guest}`, 1380, 60, 600);
  words("Scan with your phone's camera", 1452, 40, 450);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `${guest.replace(/[\\/:*?"<>|]/g, " ").trim()} QR code.png`;
  a.click();
}
