import { MonthChart } from '../components/MonthChart';
import { ResourceRow } from '../components/ResourceRow';
import { costPerHour, formatMinutes, formatMoney, isSubscription, minutes, monthlySpend, spent } from '../domain/calc';
import { CATEGORIES, STATUS_LABEL, type Resource, type Status } from '../domain/types';
import { EmptyState } from './EmptyState';

function HBar({ label, value, max, cur }: { label: string; value: number; max: number; cur: string }) {
  return (
    <div className="hb">
      <span>{label}</span>
      <b>{formatMoney(value, cur)}</b>
      <span className="bar">
        <i style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </span>
    </div>
  );
}

export function Insights({ list, cur }: { list: Resource[]; cur: string }) {
  if (!list.length) return <EmptyState />;
  const total = list.reduce((s, r) => s + spent(r), 0) || 1;
  const byCat = CATEGORIES.map((c) => ({ c, v: list.filter((r) => r.category === c).reduce((s, r) => s + spent(r), 0) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v);
  const byStatus = (Object.keys(STATUS_LABEL) as Status[])
    .map((k) => ({ k, v: list.filter((r) => r.status === k).reduce((s, r) => s + spent(r), 0) }))
    .filter((x) => x.v > 0);
  const unused = list.filter((r) => r.status === 'todo' || r.status === 'dropped').reduce((s, r) => s + spent(r), 0);
  const best = list
    .filter((r) => costPerHour(r) != null)
    .sort((a, b) => (costPerHour(a) ?? 0) - (costPerHour(b) ?? 0))
    .slice(0, 3);
  const subsPerYear = list.filter((r) => isSubscription(r) && !r.endDate).reduce((s, r) => s + (r.billing === 'monthly' ? r.cost * 12 : r.cost), 0);

  return (
    <>
      <h1>{unused > 0 ? `${formatMoney(unused, cur)} hasn't been used yet` : 'Every purchase is being used'}</h1>
      <p className="mut lead">
        {unused > 0
          ? `That is ${Math.round((unused / total) * 100)}% of your spending, sitting in resources marked not started or dropped.`
          : 'Nothing is marked not started or dropped.'}
      </p>

      <h2>Spending by month, last 12 months</h2>
      <MonthChart data={monthlySpend(list)} cur={cur} />

      <h2>Where it went</h2>
      <div className="hbars">
        {byCat.map(({ c, v }) => (
          <HBar key={c} label={c} value={v} max={byCat[0]?.v ?? 1} cur={cur} />
        ))}
      </div>

      <h2>What state that money is in</h2>
      <div className="hbars">
        {byStatus.map(({ k, v }) => (
          <HBar key={k} label={STATUS_LABEL[k]} value={v} max={total} cur={cur} />
        ))}
      </div>

      {subsPerYear > 0 && (
        <>
          <h2>Active subscriptions</h2>
          <p className="note">
            They cost you <strong>{formatMoney(subsPerYear, cur)} a year</strong>. Check the ones under Renewing soon on Home and decide whether each is still worth keeping.
          </p>
        </>
      )}

      <h2>Best value so far</h2>
      {best.length ? (
        <div className="list">
          {best.map((r) => (
            <ResourceRow key={r.id} r={r} cur={cur} sub={`${formatMoney(costPerHour(r) ?? 0, cur)} per hour · ${formatMinutes(minutes(r))} logged`} />
          ))}
        </div>
      ) : (
        <p className="note">Log at least 30 minutes on a resource to see its cost per hour.</p>
      )}
    </>
  );
}
