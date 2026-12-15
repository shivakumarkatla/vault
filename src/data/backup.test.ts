import { describe, expect, it } from 'vitest';
import { cleanResource, makeBackup, parseBackup, sampleResources } from './backup';

describe('cleanResource', () => {
  it('fills defaults and rejects unsafe values', () => {
    const r = cleanResource({ title: '  Book  ', cost: '-5', url: 'javascript:alert(1)', status: 'weird', category: 'Nope', progress: 400 });
    expect(r.title).toBe('Book');
    expect(r.cost).toBe(0);
    expect(r.url).toBe('');
    expect(r.status).toBe('todo');
    expect(r.category).toBe('Other');
    expect(r.progress).toBe(100);
  });

  it('keeps valid sessions only', () => {
    const r = cleanResource({ title: 'x', sessions: [{ d: '2026-01-01', m: 30 }, { d: 'bad', m: 10 }, null] });
    expect(r.sessions).toEqual([{ d: '2026-01-01', m: 30 }]);
  });
});

describe('backup round trip', () => {
  it('exports and re-imports the same items', () => {
    const items = sampleResources();
    const back = parseBackup(makeBackup(items, { cur: '₹' }));
    expect(back.items.map((i) => i.id)).toEqual(items.map((i) => i.id));
    expect(back.settings).toEqual({ cur: '₹' });
  });

  it('reads the single-file Vault backup format', () => {
    const old = JSON.stringify({ app: 'vault', version: 1, settings: { cur: '$' }, items: [{ id: 'rabc123', title: 'Old', cost: 10, billing: 'once', purchased: '2026-01-01', status: 'doing', sessions: [] }] });
    const back = parseBackup(old);
    expect(back.items[0]?.id).toBe('rabc123');
    expect(back.settings?.cur).toBe('$');
  });

  it('throws on non-backups', () => {
    expect(() => parseBackup('{"a":1}')).toThrow();
  });
});
