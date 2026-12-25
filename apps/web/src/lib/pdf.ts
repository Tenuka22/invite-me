import type { Cut, PrintLayout } from "@/lib/print-layout";

/** One card's artwork, already drawn. */
export type PdfPicture = {
  jpeg: Uint8Array;
  pixelW: number;
  pixelH: number;
};

/** One sheet: its pictures, in the order of the layout's slots. */
export type PdfPage = { pictures: PdfPicture[] };

/** Page geometry in millimetres, from `layoutFor`. `bleed` is how far the artwork goes past the cut line. */
export type PdfLayout = Pick<PrintLayout, "pageW" | "pageH" | "artW" | "artH" | "inset" | "bleed" | "slots" | "cuts">;

const PT_PER_MM = 72 / 25.4;
const pt = (mm: number) => (mm * PT_PER_MM).toFixed(3);

/** Cut marks in the margin: a short line each side of every corner of the cut line. */
function cutMarks({ pageW, pageH, inset, bleed }: PdfLayout): string {
  if (bleed === 0) return "";
  const edge = inset + bleed;
  const line = (x1: number, y1: number, x2: number, y2: number) => `${pt(x1)} ${pt(y1)} m ${pt(x2)} ${pt(y2)} l S`;
  return [
    "0.25 w 0 G",
    ...[edge, pageH - edge].flatMap((y) => [line(1, y, inset, y), line(pageW - inset, y, pageW - 1, y)]),
    ...[edge, pageW - edge].flatMap((x) => [line(x, 1, x, inset), line(x, pageH - inset, x, pageH - 1)]),
  ].join("\n");
}

/** Dashed lines between the cards of a multi-up sheet. Their ends run to the page edge. */
function cutLines(cuts: readonly Cut[]): string {
  if (cuts.length === 0) return "";
  return ["0.25 w 0 G [2 2] 0 d", ...cuts.map(({ x1, y1, x2, y2 }) => `${pt(x1)} ${pt(y1)} m ${pt(x2)} ${pt(y2)} l S`), "[] 0 d"].join("\n");
}

/** Writes a PDF with one page per sheet, at the real paper size. */
export function writePdf(pages: readonly PdfPage[], layout: PdfLayout): Blob {
  const text = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array) => {
    const bytes = typeof chunk === "string" ? text.encode(chunk) : (chunk as Uint8Array<ArrayBuffer>);
    parts.push(bytes as Uint8Array<ArrayBuffer>);
    length += bytes.length;
  };
  const object = (id: number, dictionary: string, stream?: string | Uint8Array) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${dictionary}\n`);
    if (stream !== undefined) {
      push("stream\n");
      push(stream);
      push("\nendstream\n");
    }
    push("endobj\n");
  };

  const { pageW, pageH, artW, artH, inset, bleed, slots } = layout;
  const box = (gap: number) => `[${pt(gap)} ${pt(gap)} ${pt(pageW - gap)} ${pt(pageH - gap)}]`;
  // Objects 1 and 2 are the catalogue and the page list. Each page then takes its page object, its
  // content stream and one picture object per card, numbered in that order.
  let next = 3;
  const bases = pages.map((page) => {
    const id = next;
    next += 2 + page.pictures.length;
    return id;
  });
  push("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${bases.map((id) => `${id} 0 R`).join(" ")}] >>`);
  pages.forEach(({ pictures }, i) => {
    const id = bases[i];
    const pictureId = (k: number) => id + 2 + k;
    const names = pictures.map((_, k) => `/P${k} ${pictureId(k)} 0 R`).join(" ");
    const draws = pictures.map((_, k) => {
      const { x, y } = slots[k];
      // PDF counts y up from the bottom of the page; slots are measured down from the top.
      return `q ${pt(artW)} 0 0 ${pt(artH)} ${pt(x)} ${pt(pageH - y - artH)} cm /P${k} Do Q`;
    });
    const content = [...draws, cutMarks(layout), cutLines(layout.cuts)].filter(Boolean).join("\n");
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(pageW)} ${pt(pageH)}] /BleedBox ${box(inset)} /TrimBox ${box(inset + bleed)} /Resources << /XObject << ${names} >> >> /Contents ${id + 1} 0 R >>`,
    );
    object(id + 1, `<< /Length ${text.encode(content).length} >>`, content);
    pictures.forEach(({ jpeg, pixelW, pixelH }, k) => {
      object(pictureId(k), `<< /Type /XObject /Subtype /Image /Width ${pixelW} /Height ${pixelH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
    });
  });

  const start = length;
  const count = offsets.length;
  const rows = offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  push(`xref\n0 ${count}\n0000000000 65535 f \n${rows}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
