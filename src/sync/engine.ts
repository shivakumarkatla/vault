import type { SupabaseClient } from '@supabase/supabase-js';
import { onLocalChange } from '../data/changes';
import { cleanResource } from '../data/backup';
import { db, getMeta, setMeta } from '../data/db';
import type { Resource } from '../domain/types';
import { setSyncStatus } from './status';
import { supabase } from './supabase';

/*
 * Local-first sync:
 *   1. Pull rows the server changed since our last pull (by server `synced_at`).
 *      A remote row wins if its updated_at is newer than the local copy.
 *   2. Push every local row marked dirty. The server trigger ignores stale writes.
 * IndexedDB stays the source the UI reads from, so the app never waits on the network.
 */

const PAGE = 500;
let running = false;
let again = false;
let userId: string | null = null;

interface Row {
  id: string;
  data: Record<string, unknown>;
  updated_at: number;
  deleted: boolean;
  synced_at: string;
}

async function pull(sb: SupabaseClient, uid: string): Promise<void> {
  const key = `lastPulled:${uid}`;
  let since = (await getMeta<string>(key)) ?? '1970-01-01T00:00:00Z';
  for (;;) {
    const { data, error } = await sb
      .from('resources')
      .select('id,data,updated_at,deleted,synced_at')
      .gt('synced_at', since)
      .order('synced_at', { ascending: true })
      .limit(PAGE);
    if (error) throw error;
    const rows = (data ?? []) as Row[];
    if (!rows.length) break;
    await db.transaction('rw', db.resources, async () => {
      for (const row of rows) {
        const local = await db.resources.get(row.id);
        if (!local || row.updated_at > local.updatedAt) {
          const r = cleanResource({ ...row.data, id: row.id });
          await db.resources.put({ ...r, updatedAt: row.updated_at, deleted: row.deleted, dirty: 0 });
        }
      }
    });
    since = rows[rows.length - 1]!.synced_at;
    await setMeta(key, since);
    if (rows.length < PAGE) break;
  }
}

async function push(sb: SupabaseClient, uid: string): Promise<void> {
  const dirty = await db.resources.where('dirty').equals(1).toArray();
  for (let i = 0; i < dirty.length; i += PAGE) {
    const batch = dirty.slice(i, i + PAGE);
    const payload = batch.map(({ dirty: _d, ...r }: Resource) => ({
      user_id: uid,
      id: r.id,
      data: r,
      updated_at: r.updatedAt,
      deleted: !!r.deleted,
    }));
    const { error } = await sb.from('resources').upsert(payload, { onConflict: 'user_id,id' });
    if (error) throw error;
    await db.transaction('rw', db.resources, async () => {
      for (const r of batch) {
        const cur = await db.resources.get(r.id);
        // Only clear the flag if nothing changed while we were pushing.
        if (cur && cur.updatedAt === r.updatedAt) await db.resources.update(r.id, { dirty: 0 });
      }
    });
  }
}

export async function syncNow(): Promise<void> {
  const sb = supabase;
  if (!sb || !userId) return;
  if (running) {
    again = true;
    return;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setSyncStatus({ state: 'error', error: 'Offline. Changes are saved and will sync later.' });
    return;
  }
  running = true;
  setSyncStatus({ state: 'syncing', error: undefined });
  try {
    await pull(sb, userId);
    await push(sb, userId);
    setSyncStatus({ state: 'idle', lastSynced: Date.now() });
  } catch (e) {
    setSyncStatus({ state: 'error', error: e instanceof Error ? e.message : 'Sync failed' });
  } finally {
    running = false;
    if (again) {
      again = false;
      void syncNow();
    }
  }
}

let started = false;

/** Call once at startup. Safe to call when sync isn't configured. */
export function startSync(): void {
  if (started) return;
  started = true;
  const sb = supabase;
  if (!sb) {
    setSyncStatus({ state: 'off' });
    return;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const soon = (ms = 1500) => {
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), ms);
  };

  const apply = (session: { user: { id: string; email?: string } } | null) => {
    userId = session?.user.id ?? null;
    if (userId) {
      setSyncStatus({ state: 'idle', email: session?.user.email });
      soon(100);
    } else setSyncStatus({ state: 'signed-out', email: undefined });
  };

  void sb.auth.getSession().then(({ data }) => apply(data.session));
  sb.auth.onAuthStateChange((_event, session) => apply(session));

  onLocalChange(() => soon());
  window.addEventListener('online', () => soon(100));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') soon(100);
  });
  setInterval(() => {
    if (document.visibilityState === 'visible') void syncNow();
  }, 5 * 60_000);
}

export async function sendSignInLink(email: string): Promise<void> {
  if (!supabase) throw new Error('Sync is not set up');
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + window.location.pathname },
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await supabase?.auth.signOut();
}
