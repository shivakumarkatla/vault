import { useState, type FormEvent } from 'react';
import { cleanResource, newId } from '../data/backup';
import { saveResource } from '../data/repo';
import { todayIso } from '../domain/dates';
import { BILLING_LABEL, CATEGORIES, STATUS_LABEL, type Resource } from '../domain/types';
import { useUI } from '../ui/UIContext';

type Draft = Record<string, string>;

function toDraft(r?: Resource): Draft {
  return {
    title: r?.title ?? '',
    category: r?.category ?? 'Course',
    platform: r?.platform ?? '',
    cost: r ? String(r.cost) : '',
    billing: r?.billing ?? 'once',
    purchased: r?.purchased ?? todayIso(),
    endDate: r?.endDate ?? '',
    status: r?.status ?? 'todo',
    estHours: r?.estHours != null ? String(r.estHours) : '',
    url: r?.url ?? '',
    tags: r?.tags ?? '',
  };
}

export function ResourceForm({ existing, cur }: { existing?: Resource; cur: string }) {
  const { closeSheet, openDetail, toast } = useUI();
  const [d, setD] = useState<Draft>(() => toDraft(existing));
  const [error, setError] = useState('');
  const set = (k: string) => (e: { target: { value: string } }) => setD((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (d.url && !/^https:\/\//i.test(d.url)) return setError('Links need to start with https://');
    if (d.endDate && d.purchased && d.endDate < d.purchased) return setError('The stop date is before the purchase date.');
    const progress = existing ? existing.progress : d.status === 'done' ? 100 : 0;
    const r = cleanResource({
      ...(existing ?? {}),
      ...d,
      endDate: d.billing === 'once' ? '' : d.endDate,
      estHours: d.estHours === '' ? null : d.estHours,
      id: existing?.id ?? newId(),
      progress: d.status === 'done' ? 100 : progress,
      createdAt: existing?.createdAt ?? Date.now(),
    });
    await saveResource(r);
    if (!existing) toast('Added. Log time on it as you go.');
    openDetail(r.id);
  }

  const opts = (m: Record<string, string>) =>
    Object.entries(m).map(([k, v]) => (
      <option key={k} value={k}>
        {v}
      </option>
    ));

  return (
    <>
      <div className="sh">
        <h3>{existing ? 'Edit resource' : 'Add a resource'}</h3>
        <button className="x" onClick={closeSheet} aria-label="Close">
          ×
        </button>
      </div>
      <form className="form" style={{ marginTop: 14 }} onSubmit={submit}>
        <label>
          Title
          <input required maxLength={120} value={d.title} onChange={set('title')} placeholder="e.g. Advanced React patterns" autoFocus={!existing} />
        </label>
        <div className="g2">
          <label>
            Category
            <select value={d.category} onChange={set('category')}>
              {opts(Object.fromEntries(CATEGORIES.map((c) => [c, c])))}
            </select>
          </label>
          <label>
            Platform or seller
            <input maxLength={60} value={d.platform} onChange={set('platform')} placeholder="Udemy, Amazon…" />
          </label>
        </div>
        <div className="g2">
          <label>
            Price ({cur})
            <input required type="number" min={0} step="any" inputMode="decimal" value={d.cost} onChange={set('cost')} />
          </label>
          <label>
            Payment
            <select value={d.billing} onChange={set('billing')}>
              {opts(BILLING_LABEL)}
            </select>
          </label>
        </div>
        <div className="g2">
          <label>
            Bought on
            <input required type="date" value={d.purchased} onChange={set('purchased')} />
          </label>
          {d.billing !== 'once' && (
            <label>
              Stopped paying on
              <input type="date" value={d.endDate} onChange={set('endDate')} />
            </label>
          )}
        </div>
        {d.billing !== 'once' && (
          <p className="small mut" style={{ margin: '-8px 0 0' }}>
            Vault counts each renewal from the purchase date until today, or until the date you stopped paying.
          </p>
        )}
        <div className="g2">
          <label>
            Status
            <select value={d.status} onChange={set('status')}>
              {opts(STATUS_LABEL)}
            </select>
          </label>
          <label>
            Length in hours (optional)
            <input type="number" min={0} step="any" value={d.estHours} onChange={set('estHours')} />
          </label>
        </div>
        <label>
          Link (optional)
          <input type="url" maxLength={500} value={d.url} onChange={set('url')} placeholder="https://" />
        </label>
        <label>
          Tags (optional)
          <input maxLength={120} value={d.tags} onChange={set('tags')} placeholder="react, career, fitness" />
        </label>
        {error && (
          <p className="small" role="alert" style={{ color: 'var(--warn)', margin: 0 }}>
            {error}
          </p>
        )}
        <button className="btn primary" type="submit">
          {existing ? 'Save changes' : 'Add to Vault'}
        </button>
      </form>
    </>
  );
}
