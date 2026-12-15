import { describe, expect, it } from 'vitest';
import { charges, costPerHour, idleDays, monthlySpend, nextRenewal, progressOf, spent, summarize } from './calc';
import type { Resource } from './types';

const base: Resource = {
  id: 'a',
  title: 'Test',
  category: 'Course',
  platform: '',
  cost: 100,
  billing: 'once',
  purchased: '2026-01-31',
  endDate: '',
  status: 'doing',
  progress: 50,
  estHours: null,
  url: '',
  tags: '',
  notes: '',
  rating: 0,
  sessions: [],
  createdAt: 0,
  updatedAt: 0,
};

describe('charges', () => {
  it('one-time purchase is a single charge', () => {
    expect(charges(base, '2026-12-15')).toEqual([{ d: '2026-01-31', a: 100 }]);
  });

  it('monthly subscription counts each renewal and clamps month ends', () => {
    const c = charges({ ...base, billing: 'monthly' }, '2026-04-15');
    expect(c.map((x) => x.d)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31']);
    expect(spent({ ...base, billing: 'monthly' }, '2026-04-15')).toBe(300);
  });

  it('stops counting after the end date', () => {
    const r = { ...base, billing: 'monthly' as const, endDate: '2026-02-28' };
    expect(charges(r, '2026-12-15')).toHaveLength(2);
    expect(nextRenewal(r, '2026-12-15')).toBeNull();
  });

  it('yearly renewal date', () => {
    expect(nextRenewal({ ...base, billing: 'yearly' }, '2026-12-15')).toBe('2027-01-31');
  });
});

describe('usage', () => {
  it('completed means 100% regardless of slider', () => {
    expect(progressOf({ ...base, status: 'done', progress: 10 })).toBe(100);
  });

  it('cost per hour needs 30 minutes', () => {
    expect(costPerHour({ ...base, sessions: [{ d: '2026-02-01', m: 20 }] }, '2026-12-15')).toBeNull();
    expect(costPerHour({ ...base, sessions: [{ d: '2026-02-01', m: 120 }] }, '2026-12-15')).toBe(50);
  });

  it('idle days count from the last session, else the purchase', () => {
    expect(idleDays(base, '2026-02-10')).toBe(10);
    expect(idleDays({ ...base, sessions: [{ d: '2026-02-08', m: 5 }] }, '2026-02-10')).toBe(2);
  });

  it('summary weights use by money', () => {
    const s = summarize([base, { ...base, id: 'b', cost: 300, progress: 0, status: 'todo' }], '2026-12-15');
    expect(s.total).toBe(400);
    expect(s.usedPct).toBeCloseTo(12.5);
  });

  it('monthly spend buckets the last 12 months', () => {
    const m = monthlySpend([base], 12, '2026-12-15');
    expect(m).toHaveLength(12);
    expect(m.find((x) => x.month === '2026-01')?.amount).toBe(100);
  });
});
