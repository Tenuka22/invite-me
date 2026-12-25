const BROWSERS: [RegExp, string][] = [
  [/SamsungBrowser/, "Samsung Internet"],
  [/Edg/, "Edge"],
  [/OPR|Opera/, "Opera"],
  [/Firefox|FxiOS/, "Firefox"],
  [/Chrome|CriOS/, "Chrome"],
  [/Safari/, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Mac OS|Macintosh/, "Mac"],
  [/CrOS/, "Chromebook"],
  [/Linux/, "Linux"],
];

/** "Chrome on Android" from a browser's user agent. The first match wins, since most browsers also claim to be others. */
export function deviceName(agent: string | null | undefined): { name: string; phone: boolean } {
  const find = (list: [RegExp, string][]) => list.find(([sign]) => sign.test(agent ?? ""))?.[1];
  const browser = find(BROWSERS);
  const system = find(SYSTEMS);
  return { name: [browser, system].filter(Boolean).join(" on ") || "Unknown device", phone: system === "iPhone" || system === "Android" };
}
