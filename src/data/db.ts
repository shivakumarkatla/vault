import Dexie, { type Table } from 'dexie';
import type { Resource } from '../domain/types';

export interface MetaRow {
  key: string;
  value: unknown;
}

/**
 * Local-first store (IndexedDB). Every screen reads from here, so the app works fully offline.
 * Add a new `this.version(n)` block for schema changes; never edit an old one.
 */
class VaultDB extends Dexie {
  resources!: Table<Resource, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super('vault');
    this.version(1).stores({
      resources: 'id, updatedAt, dirty, status, category',
      meta: 'key',
    });
  }
}

export const db = new VaultDB();

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}
