import type { Music } from "@invite-me/api/invites/card";

/**
 * Quiet music made in the browser, so no audio files ship. Each piece is built from a few plain
 * voices. It only starts from the guest's own tap, never on its own.
 */
export type Piece = Exclude<Music, "off">;
export type Playing = { stop: () => void };

const ROOT = 293.66;
/** A pentatonic scale, so any note sounds right beside any other. */
const SCALE = [0, 2, 4, 7, 9, 12, 14].map((step) => ROOT * 2 ** (step / 12));

export function startMusic(piece: Piece): Playing {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
  master.connect(ctx.destination);

  // A soft echo lets notes hang in the air.
  const echo = ctx.createDelay(1.5);
  echo.delayTime.value = 0.42;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.32;
  echo.connect(feedback).connect(echo);
  echo.connect(master);

  const drones: OscillatorNode[] = [];

  const note = (freq: number, type: OscillatorType, level: number, when: number, length: number) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(level, when + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(env);
    env.connect(master);
    env.connect(echo);
    osc.start(when);
    osc.stop(when + length + 0.1);
  };

  const bell = (freq: number) => {
    const now = ctx.currentTime;
    note(freq, "sine", 0.09, now, 3.5);
    note(freq * 2.76, "sine", 0.025, now, 3.5);
  };

  const kick = () => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.25);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.35, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    osc.connect(env).connect(master);
    osc.start(now);
    osc.stop(now + 0.7);
  };

  let step = 3;
  const flute = () => {
    step = Math.min(SCALE.length - 1, Math.max(0, step + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.7 ? 1 : 2)));
    note(SCALE[step], "triangle", 0.06, ctx.currentTime, 2.8);
  };

  // Each piece schedules its own notes at irregular gaps, so the loop never sounds mechanical.
  const every = (min: number, spread: number, play: () => void) => {
    const tick = () => {
      play();
      timer = window.setTimeout(tick, min + Math.random() * spread);
    };
    timer = window.setTimeout(tick, 1200);
  };
  let timer = 0;

  if (piece === "pads" || piece === "bells") {
    if (piece === "pads") {
      for (const freq of [ROOT / 2, ROOT, ROOT * 1.5]) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const env = ctx.createGain();
        env.gain.value = 0.05;
        osc.connect(env).connect(master);
        osc.start();
        drones.push(osc);
      }
    }
    every(piece === "pads" ? 2600 : 1800, piece === "pads" ? 3800 : 2600, () => bell(SCALE[Math.floor(Math.random() * SCALE.length)]));
  } else if (piece === "flute") {
    every(1800, 1400, flute);
  } else {
    every(1300, 0, kick);
  }

  return {
    stop() {
      window.clearTimeout(timer);
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.8);
      window.setTimeout(() => {
        for (const osc of drones) osc.stop();
        void ctx.close();
      }, 900);
    },
  };
}
