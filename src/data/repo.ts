import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_SETTINGS, type Resource, type Settings } from '../domain/types';
import { emitLocalChange } from './changes';
import { db, getMeta, setMeta } from './db';

/** Live list of all non-deleted resources. `undefined` while the first read is loading. */
export function useResources(): Resource[] | undefined {
  return useLiveQuery(() => db.resources.filter((r) => !r.deleted).toArray(), []);
}

export function useResource(id: string | undefined): Resource | undefined {
  return useLiveQuery(async () => {
    if (!id) return undefined;
    const r = await db.resources.get(id);
    return r && !r.deleted ? r : undefined;
  }, [id]);
}

export async function saveResource(r: Resource): Promise<void> {
  await db.resources.put({ ...r, updatedAt: Date.now(), dirty: 1 });
  emitLocalChange();
}

export async function saveMany(list: Resource[]): Promise<void> {
  const now = Date.now();
  await db.resources.bulkPut(list.map((r, i) => ({ ...r, updatedAt: now + i, dirty: 1 as const })));
  emitLocalChange();
}

/** Soft delete, so other devices learn about it when they sync. */
export async function deleteResource(id: string): Promise<void> {
  const r = await db.resources.get(id);
  if (!r) return;
  await db.resources.put({ ...r, deleted: true, updatedAt: Date.now(), dirty: 1 });
  emitLocalChange();
}

export async function deleteMany(ids: string[]): Promise<void> {
  const rows = await db.resources.bulkGet(ids);
  const now = Date.now();
  await db.resources.bulkPut(
    rows.filter((r): r is Resource => !!r).map((r) => ({ ...r, deleted: true, updatedAt: now, dirty: 1 as const })),
  );
  emitLocalChange();
}

export async function restoreResource(r: Resource): Promise<void> {
  await saveResource({ ...r, deleted: false });
}

export function useSettings(): Settings {
  return useLiveQuery(async () => ({ ...DEFAULT_SETTINGS, ...(await getMeta<Settings>('settings')) }), []) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(s: Settings): Promise<void> {
  await setMeta('settings', s);
}
