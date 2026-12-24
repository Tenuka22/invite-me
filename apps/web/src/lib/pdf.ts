export type PdfPage = {
  /** The artwork, already drawn. */
  jpeg: Uint8Array;
  pixelW: number;
  pixelH: number;
};

/** Page geometry in millimetres, from `layoutFor`. `bleed` is how far the artwork goes past the cut line. */
export type PdfLayout = { pageW: number; pageH: number; artW: number; artH: number; inset: number; bleed: number };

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

/** Writes a PDF with one full-page picture per page, at the real paper size. */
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

  const { pageW, pageH, artW, artH, inset, bleed } = layout;
  const box = (gap: number) => `[${pt(gap)} ${pt(gap)} ${pt(pageW - gap)} ${pt(pageH - gap)}]`;
  // Objects 1 and 2 are the catalogue and the page list; each page then takes three.
  const first = (i: number) => 3 + i * 3;
  push("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first(i)} 0 R`).join(" ")}] >>`);
  pages.forEach(({ jpeg, pixelW, pixelH }, i) => {
    const id = first(i);
    const content = `q ${pt(artW)} 0 0 ${pt(artH)} ${pt(inset)} ${pt(inset)} cm /Card Do Q\n${cutMarks(layout)}`;
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(pageW)} ${pt(pageH)}] /BleedBox ${box(inset)} /TrimBox ${box(inset + bleed)} /Resources << /XObject << /Card ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`,
    );
    object(id + 1, `<< /Type /XObject /Subtype /Image /Width ${pixelW} /Height ${pixelH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
    object(id + 2, `<< /Length ${text.encode(content).length} >>`, content);
  });

  const start = length;
  const count = offsets.length;
  const rows = offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  push(`xref\n0 ${count}\n0000000000 65535 f \n${rows}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
