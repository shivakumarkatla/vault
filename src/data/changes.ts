/** Tiny pub/sub so the sync engine hears about local edits without a dependency on the UI. */
const listeners = new Set<() => void>();

export function onLocalChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitLocalChange(): void {
  listeners.forEach((fn) => fn());
}
