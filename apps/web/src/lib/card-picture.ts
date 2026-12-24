import { domToCanvas } from "modern-screenshot";

const QUALITY = 0.93;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Draws the page it runs in as a JPEG, once its fonts and pictures are in and its words have been fitted. */
export async function drawPage(scale: number): Promise<{ jpeg: ArrayBuffer; width: number; height: number }> {
  await nextFrame();
  await document.fonts.ready;
  await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined)));
  // The fit logic measures after the fonts land, then settles over a few frames.
  await new Promise((resolve) => setTimeout(resolve, 250));
  await nextFrame();
  const canvas = await domToCanvas(document.querySelector<HTMLElement>(".stage")!, {
    scale,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: "#ffffff",
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!blob) throw new Error("This browser couldn't draw the card. Use Print instead.");
  return { jpeg: await blob.arrayBuffer(), width: canvas.width, height: canvas.height };
}
