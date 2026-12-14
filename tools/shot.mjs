/**
 * Full-page screenshots at a fixed viewport, driven over CDP with the system Chrome.
 *
 *   bun tools/shot.mjs --url http://localhost:3001/ --width 360 --out docs/shots/home-360.png
 *
 * Reuses one persistent profile so a sign-in done once stays signed in. Runs headless unless
 * --headed is passed (use that when the page needs a real gesture or a popup).
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9333;
const PROFILE = "C:\\Users\\tenuk\\AppData\\Local\\Temp\\opencode\\chrome-profile";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
}

const url = arg("url");
if (!url) {
  console.error("missing --url");
  process.exit(2);
}
const width = Number(arg("width", 1280));
const height = Number(arg("height", 900));
const out = arg("out");
const full = !process.argv.includes("--viewport-only");
const wait = Number(arg("wait", 900));
const label = arg("label", url);

async function ensureChrome() {
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    if (res.ok) return;
  } catch {
    /* not running yet */
  }
  mkdirSync(PROFILE, { recursive: true });
  const args = [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    "--headless=new",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--window-size=1280,900",
    "about:blank",
  ];
  const child = spawn(CHROME, args, { detached: true, stdio: "ignore" });
  child.unref();
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return;
    } catch {
      /* keep waiting */
    }
  }
  throw new Error("chrome did not start");
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
        return;
      }
      if (msg.method) {
        for (const fn of this.listeners) fn(msg);
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    this.ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  on(fn) {
    this.listeners.push(fn);
  }
  waitFor(method, sessionId, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), timeout);
      const off = (msg) => {
        if (msg.method !== method) return;
        if (sessionId && msg.sessionId !== sessionId) return;
        clearTimeout(timer);
        this.listeners.splice(this.listeners.indexOf(off), 1);
        resolve(msg.params);
      };
      this.on(off);
    });
  }
}

async function main() {
  await ensureChrome();
  const version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener("open", res);
    ws.addEventListener("error", rej);
  });
  const cdp = new Cdp(ws);

  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });

  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);
  await cdp.send(
    "Emulation.setDeviceMetricsOverride",
    { width, height, deviceScaleFactor: 1, mobile: width < 768, screenWidth: width, screenHeight: height },
    sessionId,
  );

  const loaded = cdp.waitFor("Page.loadEventFired", sessionId, 60000);
  await cdp.send("Page.navigate", { url }, sessionId);
  await loaded;
  await new Promise((r) => setTimeout(r, wait));

  let clip;
  if (full) {
    const metrics = await cdp.send("Page.getLayoutMetrics", {}, sessionId);
    const size = metrics.cssContentSize ?? metrics.contentSize;
    clip = { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1 };
  }

  const shot = await cdp.send(
    "Page.captureScreenshot",
    { format: "png", captureBeyondViewport: full, ...(clip ? { clip } : {}) },
    sessionId,
  );

  if (out) {
    const path = resolve(out);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, Buffer.from(shot.data, "base64"));
    console.log(`${label} @ ${width}px -> ${path}`);
  } else {
    console.log(`${label} @ ${width}px -> ${shot.data.length} base64 chars (no --out)`);
  }

  await cdp.send("Target.closeTarget", { targetId });
  ws.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
