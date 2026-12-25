/** Undo and redo for one value. Changes to the same field in quick succession count as one step. */
export type History<T> = { past: T[]; now: T; future: T[]; /** What the last change touched, and when. */ field: string | null; at: number };

/** Typing without a pause this long is one step. */
const PAUSE_MS = 900;
const MAX_STEPS = 100;

export const startHistory = <T>(now: T): History<T> => ({ past: [], now, future: [], field: null, at: 0 });

export function edit<T>(history: History<T>, now: T, field: string, at = Date.now()): History<T> {
  if (now === history.now) return history;
  const same = history.field === field && at - history.at < PAUSE_MS;
  return { past: same ? history.past : [...history.past, history.now].slice(-MAX_STEPS), now, future: [], field, at };
}

export function undo<T>(history: History<T>): History<T> {
  const before = history.past.at(-1);
  if (before === undefined) return history;
  return { past: history.past.slice(0, -1), now: before, future: [history.now, ...history.future], field: null, at: 0 };
}

export function redo<T>(history: History<T>): History<T> {
  const [next, ...future] = history.future;
  if (next === undefined) return history;
  return { past: [...history.past, history.now], now: next, future, field: null, at: 0 };
}
