/**
 * The die-cut outline: a rounded rectangle whose edge swells in and out. The wavelength is set in
 * the same units as the box, and each side length only changes how many waves there are, so the
 * rhythm is the same at any aspect ratio; nothing is ever stretched.
 */
export function wavePath(width: number, height: number): string {
  const wave = Math.min(190, Math.min(width, height) * 0.27);
  const amp = wave * 0.082;
  // The crests touch the box, so the whole wave stays inside it.
  const inset = amp * 1.35;
  const w = width - inset * 2;
  const h = height - inset * 2;
  const r = Math.min(wave * 0.75, w / 3, h / 3);
  const straightW = w - r * 2;
  const straightH = h - r * 2;
  const arc = (Math.PI / 2) * r;
  const total = 2 * (straightW + straightH) + 4 * arc;
  const count = Math.max(8, Math.round(total / wave));
  const step = Math.max(total / (count * 14), 0.5);

  /** Point and outward normal at distance `s` round the rounded rectangle, clockwise from the top left. */
  const at = (s: number): [number, number, number, number] => {
    const sides: [number, (d: number) => [number, number, number, number]][] = [
      [straightW, (d) => [r + d, 0, 0, -1]],
      [arc, (d) => corner(w - r, r, -Math.PI / 2 + d / r)],
      [straightH, (d) => [w, r + d, 1, 0]],
      [arc, (d) => corner(w - r, h - r, d / r)],
      [straightW, (d) => [w - r - d, h, 0, 1]],
      [arc, (d) => corner(r, h - r, Math.PI / 2 + d / r)],
      [straightH, (d) => [0, h - r - d, -1, 0]],
      [arc, (d) => corner(r, r, Math.PI + d / r)],
    ];
    for (const [length, point] of sides) {
      if (s <= length) return point(s);
      s -= length;
    }
    return [r, 0, 0, -1];
  };
  const corner = (cx: number, cy: number, a: number): [number, number, number, number] => [
    cx + Math.cos(a) * r,
    cy + Math.sin(a) * r,
    Math.cos(a),
    Math.sin(a),
  ];

  let d = "";
  for (let s = 0; s < total; s += step) {
    const t = s / total;
    const turn = Math.PI * 2 * t;
    // A slow drift in height and spacing keeps the cut from looking machine-regular.
    const swell = Math.sin(
      turn * count + 0.55 * Math.sin(turn * 3 + 1) + 0.35 * Math.sin(turn * 5),
    );
    const lift = amp * swell * (1 + 0.22 * Math.sin(turn * 4 + 2) + 0.12 * Math.sin(turn * 7));
    const [x, y, nx, ny] = at(s);
    d += `${d ? "L" : "M"}${(x + nx * lift + inset).toFixed(1)} ${(y + ny * lift + inset).toFixed(1)}`;
  }
  return `${d}Z`;
}
