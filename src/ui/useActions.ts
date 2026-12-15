import { useCallback } from 'react';
import { formatMinutes } from '../domain/calc';
import { todayIso } from '../domain/dates';
import type { Resource } from '../domain/types';
import { db } from '../data/db';
import { saveResource } from '../data/repo';
import { timerStore } from './timer';
import { useUI } from './UIContext';

/** Shared user actions: logging time and the study timer. */
export function useActions() {
  const { toast } = useUI();

  const logMinutes = useCallback(
    async (r: Resource, m: number, d = todayIso(), n?: string) => {
      const mins = Math.round(m);
      if (!(mins > 0)) return;
      const status = r.status === 'todo' || r.status === 'paused' ? 'doing' : r.status;
      await saveResource({ ...r, status, sessions: [...r.sessions, { d, m: mins, ...(n ? { n } : {}) }] });
      toast(`Logged ${formatMinutes(mins)} on ${r.title}`);
    },
    [toast],
  );

  const stopTimer = useCallback(async () => {
    const t = timerStore.get();
    if (!t) return;
    timerStore.set(null);
    const r = await db.resources.get(t.id);
    const m = Math.round((Date.now() - t.start) / 60_000);
    if (!r || r.deleted) return;
    if (m < 1) toast('Under a minute, so nothing was logged');
    else await logMinutes(r, m);
  }, [logMinutes, toast]);

  const toggleTimer = useCallback(
    async (id: string) => {
      const t = timerStore.get();
      if (t?.id === id) return stopTimer();
      if (t) await stopTimer();
      timerStore.set({ id, start: Date.now() });
    },
    [stopTimer],
  );

  return { logMinutes, toggleTimer, stopTimer };
}
