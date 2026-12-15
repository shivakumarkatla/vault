import { useMemo, useState } from 'react';
import { ResourceRow } from '../components/ResourceRow';
import { costPerHour, formatMoney, idleDays, progressOf, spent } from '../domain/calc';
import { CATEGORIES, STATUS_LABEL, type Resource, type Status } from '../domain/types';
import { EmptyState } from './EmptyState';

const SORTS = {
  recent: { label: 'Newest first', fn: (a: Resource, b: Resource) => b.purchased.localeCompare(a.purchased) },
  cost: { label: 'Most spent', fn: (a: Resource, b: Resource) => spent(b) - spent(a) },
  progress: { label: 'Most progress', fn: (a: Resource, b: Resource) => progressOf(b) - progressOf(a) },
  value: { label: 'Best value (cost per hour)', fn: (a: Resource, b: Resource) => (costPerHour(a) ?? Infinity) - (costPerHour(b) ?? Infinity) },
  idle: { label: 'Idle the longest', fn: (a: Resource, b: Resource) => idleDays(b) - idleDays(a) },
};
type SortKey = keyof typeof SORTS;

/** Filters survive switching tabs within a visit. */
const remembered = { q: '', cat: 'All', st: 'all' as Status | 'all', sort: 'recent' as SortKey };

export function Library({ list, cur }: { list: Resource[]; cur: string }) {
  const [q, setQ] = useState(remembered.q);
  const [cat, setCat] = useState(remembered.cat);
  const [st, setSt] = useState(remembered.st);
  const [sort, setSort] = useState(remembered.sort);
  Object.assign(remembered, { q, cat, st, sort });

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return list
      .filter((r) => (cat === 'All' || r.category === cat) && (st === 'all' || r.status === st))
      .filter((r) => !needle || [r.title, r.platform, r.tags, r.notes].join(' ').toLowerCase().includes(needle))
      .sort(SORTS[sort].fn);
  }, [list, q, cat, st, sort]);

  if (!list.length) return <EmptyState />;
  const shownTotal = shown.reduce((s, r) => s + spent(r), 0);

  return (
    <>
      <h1>Library</h1>
      <p className="mut lead">
        {shown.length} of {list.length} · {formatMoney(shownTotal, cur)}
      </p>
      <div className="tools">
        <input type="search" placeholder="Search title, platform, tags, notes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <div className="chips" role="group" aria-label="Category">
          {['All', ...CATEGORIES].map((c) => (
            <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="g2">
          <select value={st} onChange={(e) => setSt(e.target.value as Status | 'all')} aria-label="Status">
            <option value="all">Any status</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="list">
        {shown.map((r) => {
          const cph = costPerHour(r);
          return (
            <ResourceRow
              key={r.id}
              r={r}
              cur={cur}
              sub={[r.category, r.platform, `${progressOf(r)}%`, cph ? `${formatMoney(cph, cur)}/h` : ''].filter(Boolean).join(' · ')}
            />
          );
        })}
        {!shown.length && <p className="note">Nothing matches. Clear the search or pick another filter.</p>}
      </div>
    </>
  );
}
