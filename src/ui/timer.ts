import { useEffect, useState, useSyncExternalStore } from 'react';

/** The running study timer. Kept in localStorage so it survives reloads and app switches. */
export interface RunningTimer {
  id: string;
  start: number;
}

const KEY = 'vault.timer';
let current: RunningTimer | null = read();
const subs = new Set<() => void>();

function read(): RunningTimer | null {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) ?? 'null') as RunningTimer | null;
    return t && typeof t.id === 'string' && typeof t.start === 'number' ? t : null;
  } catch {
    return null;
  }
}

export const timerStore = {
  get: () => current,
  set(t: RunningTimer | null) {
    current = t;
    try {
      if (t) localStorage.setItem(KEY, JSON.stringify(t));
      else localStorage.removeItem(KEY);
    } catch {
      /* storage unavailable: timer still works for this session */
    }
    subs.forEach((f) => f());
  },
};

export function useTimer(): RunningTimer | null {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    timerStore.get,
  );
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** Live "m:ss" for a start time, ticking each second. */
export function useElapsed(start: number | undefined): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!start) return;
    setNow(Date.now());
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [start]);
  return start ? formatClock(now - start) : '';
}
