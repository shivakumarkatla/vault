import { useSyncExternalStore } from 'react';

export interface SyncStatus {
  state: 'off' | 'signed-out' | 'idle' | 'syncing' | 'error';
  email?: string;
  lastSynced?: number;
  error?: string;
}

let status: SyncStatus = { state: 'off' };
const subs = new Set<() => void>();

export function setSyncStatus(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch };
  subs.forEach((f) => f());
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => status,
  );
}
