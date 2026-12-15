import { addMonths, daysBetween, iso, parseIso, todayIso } from './dates';
import type { Resource } from './types';

export interface Charge {
  d: string;
  a: number;
}

export const isSubscription = (r: Pick<Resource, 'billing'>) => r.billing === 'monthly' || r.billing === 'yearly';
const stepMonths = (r: Pick<Resource, 'billing'>) => (r.billing === 'monthly' ? 1 : 12);

/** Every payment made for a resource up to `today` (or until the user stopped paying). */
export function charges(r: Resource, today = todayIso()): Charge[] {
  const cost = Number(r.cost) || 0;
  const start = r.purchased || today;
  if (!isSubscription(r)) return [{ d: start, a: cost }];
  const endIso = r.endDate && r.endDate < today ? r.endDate : today;
  const end = parseIso(endIso);
  const out: Charge[] = [];
  for (let k = 0; k < 600; k++) {
    const t = addMonths(start, k * stepMonths(r));
    if (t > end) break;
    out.push({ d: iso(t), a: cost });
  }
  return out.length ? out : [{ d: start, a: cost }];
}

/** Next renewal date for an active subscription, or null. */
export function nextRenewal(r: Resource, today = todayIso()): string | null {
  if (!isSubscription(r) || r.endDate || !r.purchased) return null;
  for (let k = 1; k < 600; k++) {
    const d = iso(addMonths(r.purchased, k * stepMonths(r)));
    if (d > today) return d;
  }
  return null;
}

export const spent = (r: Resource, today = todayIso()) => charges(r, today).reduce((s, c) => s + c.a, 0);
export const minutes = (r: Resource) => r.sessions.reduce((s, x) => s + (Number(x.m) || 0), 0);
export const lastActive = (r: Resource): string | null =>
  r.sessions.reduce<string | null>((max, x) => (max === null || x.d > max ? x.d : max), null);
export const progressOf = (r: Resource) => (r.status === 'done' ? 100 : Math.max(0, Math.min(100, Number(r.progress) || 0)));

/** Money per hour of use. Only meaningful after 30 minutes of logged time. */
export function costPerHour(r: Resource, today = todayIso()): number | null {
  const m = minutes(r);
  return m >= 30 ? spent(r, today) / (m / 60) : null;
}

export function idleDays(r: Resource, today = todayIso()): number {
  return daysBetween(lastActive(r) ?? r.purchased ?? today, today);
}

export interface Summary {
  total: number;
  usedPct: number;
  minutes: number;
  thisYear: number;
  costPerHour: number | null;
}

export function summarize(list: Resource[], today = todayIso()): Summary {
  const year = today.slice(0, 4);
  let total = 0;
  let usedWeighted = 0;
  let mins = 0;
  let thisYear = 0;
  for (const r of list) {
    const ch = charges(r, today);
    const s = ch.reduce((a, c) => a + c.a, 0);
    total += s;
    usedWeighted += (s * progressOf(r)) / 100;
    mins += minutes(r);
    thisYear += ch.filter((c) => c.d.startsWith(year)).reduce((a, c) => a + c.a, 0);
  }
  return {
    total,
    usedPct: total ? (usedWeighted / total) * 100 : 0,
    minutes: mins,
    thisYear,
    costPerHour: mins >= 30 ? total / (mins / 60) : null,
  };
}

/** Spending per month for the last `n` months, oldest first. */
export function monthlySpend(list: Resource[], n = 12, today = todayIso()): { month: string; amount: number }[] {
  const now = parseIso(today);
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i--) keys.push(iso(new Date(now.getFullYear(), now.getMonth() - i, 1)).slice(0, 7));
  const totals = new Map(keys.map((k) => [k, 0]));
  for (const r of list)
    for (const c of charges(r, today)) {
      const k = c.d.slice(0, 7);
      if (totals.has(k)) totals.set(k, (totals.get(k) ?? 0) + c.a);
    }
  return keys.map((k) => ({ month: k, amount: totals.get(k) ?? 0 }));
}

export function formatMinutes(m: number): string {
  if (m < 60) return `${m}m`;
  return `${(m / 60).toFixed(m % 60 ? 1 : 0)}h`;
}

export function formatMoney(n: number, cur: string): string {
  return cur + Math.round(n || 0).toLocaleString(cur === '₹' ? 'en-IN' : 'en-US');
}
