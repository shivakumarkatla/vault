/** Local-time YYYY-MM-DD for a Date. */
export function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const todayIso = (): string => iso(new Date());

/** Parse YYYY-MM-DD as a local date. */
export function parseIso(s: string): Date {
  const [y = 1970, m = 1, d = 1] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Add n months, clamping the day so Jan 31 + 1 month = Feb 28/29. */
export function addMonths(s: string, n: number): Date {
  const base = parseIso(s);
  const t = new Date(base.getFullYear(), base.getMonth() + n, 1);
  const daysInMonth = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(base.getDate(), daysInMonth));
  return t;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseIso(to).getTime() - parseIso(from).getTime()) / 86_400_000);
}

export function niceDate(s: string): string {
  if (!s) return '';
  return parseIso(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export const isIsoDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
