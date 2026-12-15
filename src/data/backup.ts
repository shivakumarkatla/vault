import { isIsoDate, iso, todayIso } from '../domain/dates';
import { BILLING_LABEL, CATEGORIES, STATUS_LABEL, type Resource, type Session, type Settings } from '../domain/types';

export const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);
const str = (v: unknown, max: number): string => String(v ?? '').slice(0, max);

/** Turn anything (a backup, a form, an old version) into a valid Resource. Never trusts input. */
export function cleanResource(x: Record<string, unknown>): Resource {
  const sessions: Session[] = (Array.isArray(x.sessions) ? x.sessions : [])
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object' && isIsoDate((s as Session).d))
    .slice(-2000)
    .map((s) => ({ d: s.d as string, m: Math.max(0, Math.round(num(s.m))), ...(s.n ? { n: str(s.n, 140) } : {}) }));
  const id = typeof x.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x.id) ? x.id : newId();
  return {
    id,
    title: str(x.title, 120).trim() || 'Untitled',
    category: (CATEGORIES as readonly string[]).includes(x.category as string) ? (x.category as Resource['category']) : 'Other',
    platform: str(x.platform, 60),
    cost: Math.max(0, num(x.cost)),
    billing: (x.billing as string) in BILLING_LABEL ? (x.billing as Resource['billing']) : 'once',
    purchased: isIsoDate(x.purchased) ? x.purchased : todayIso(),
    endDate: isIsoDate(x.endDate) ? x.endDate : '',
    status: (x.status as string) in STATUS_LABEL ? (x.status as Resource['status']) : 'todo',
    progress: Math.max(0, Math.min(100, num(x.progress))),
    estHours: x.estHours === null || x.estHours === '' || x.estHours === undefined ? null : Math.max(0, num(x.estHours)),
    url: /^https:\/\//i.test(String(x.url ?? '')) ? str(x.url, 500) : '',
    tags: str(x.tags, 120),
    notes: str(x.notes, 5000),
    rating: Math.max(0, Math.min(5, Math.round(num(x.rating)))),
    sample: !!x.sample,
    sessions,
    createdAt: num(x.createdAt) || Date.now(),
    updatedAt: num(x.updatedAt) || Date.now(),
    deleted: !!x.deleted,
  };
}

export interface Backup {
  app: 'vault';
  version: 1;
  exported: string;
  settings: Settings;
  items: Resource[];
}

export function makeBackup(items: Resource[], settings: Settings): string {
  const clean = items.map(({ dirty: _d, ...r }) => r);
  const b: Backup = { app: 'vault', version: 1, exported: todayIso(), settings, items: clean as Resource[] };
  return JSON.stringify(b, null, 2);
}

/** Accepts a Vault backup (this app or the single-file version) or a bare array. */
export function parseBackup(text: string): { items: Resource[]; settings?: Settings } {
  const j: unknown = JSON.parse(text);
  const list = Array.isArray(j) ? j : (j as { items?: unknown })?.items;
  if (!Array.isArray(list)) throw new Error('No resources found in that backup');
  const items = list
    .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && !!(x as { title?: unknown }).title)
    .map(cleanResource);
  const s = !Array.isArray(j) ? (j as { settings?: Settings }).settings : undefined;
  return { items, settings: s && typeof s.cur === 'string' ? { cur: s.cur.slice(0, 3) } : undefined };
}

export function sampleResources(): Resource[] {
  const d = (n: number) => iso(new Date(Date.now() - n * 86_400_000));
  const ss = (a: [number, number][]) => a.map(([n, m]) => ({ d: d(n), m }));
  const rows: Partial<Resource>[] = [
    { title: 'Full-stack web development bootcamp', category: 'Course', platform: 'Udemy', cost: 499, purchased: d(160), status: 'doing', progress: 55, estHours: 62, sessions: ss([[40, 60], [22, 45], [9, 90], [2, 30]]) },
    { title: 'System design interview course', category: 'Course', platform: 'Educative', cost: 3999, purchased: d(75), status: 'todo', estHours: 30 },
    { title: 'Clean Architecture', category: 'Book', platform: 'Amazon', cost: 650, purchased: d(120), status: 'done', progress: 100, rating: 5, sessions: ss([[110, 90], [100, 120], [95, 80]]) },
    { title: 'Canva Pro', category: 'Software', platform: 'Canva', cost: 3999, billing: 'yearly', purchased: d(330), status: 'doing', progress: 40, sessions: ss([[30, 50], [4, 40]]) },
    { title: 'Cloud notes app', category: 'Software', platform: 'App store', cost: 299, billing: 'monthly', purchased: d(140), status: 'paused', progress: 20, sessions: ss([[60, 20]]) },
    { title: 'Resistance bands set', category: 'Gear', platform: 'Amazon', cost: 899, purchased: d(50), status: 'doing', progress: 35, sessions: ss([[20, 30], [6, 25]]) },
  ];
  return rows.map((r) => cleanResource({ ...r, sample: true, tags: 'sample' } as Record<string, unknown>));
}
