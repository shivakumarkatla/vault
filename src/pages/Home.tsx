import { ResourceRow } from '../components/ResourceRow';
import { UseMeter } from '../components/UseMeter';
import { formatMinutes, formatMoney, idleDays, lastActive, minutes, nextRenewal, summarize } from '../domain/calc';
import { niceDate, todayIso, daysBetween } from '../domain/dates';
import { BILLING_LABEL, type Resource } from '../domain/types';
import { useElapsed, useTimer } from '../ui/timer';
import { useActions } from '../ui/useActions';
import { EmptyState } from './EmptyState';

export function Home({ list, cur }: { list: Resource[]; cur: string }) {
  const timer = useTimer();
  const clock = useElapsed(timer?.start);
  const { logMinutes, toggleTimer, stopTimer } = useActions();
  if (!list.length) return <EmptyState />;

  const today = todayIso();
  const s = summarize(list, today);
  const running = timer ? list.find((r) => r.id === timer.id) : undefined;
  const going = list
    .filter((r) => r.status === 'doing')
    .sort((a, b) => (lastActive(b) ?? '').localeCompare(lastActive(a) ?? ''))
    .slice(0, 4);
  const dusty = list
    .filter((r) => ['todo', 'doing', 'paused'].includes(r.status) && idleDays(r, today) >= 14)
    .sort((a, b) => idleDays(b, today) - idleDays(a, today))
    .slice(0, 4);
  const renewing = list
    .map((r) => ({ r, d: nextRenewal(r, today) }))
    .filter((x): x is { r: Resource; d: string } => !!x.d && daysBetween(today, x.d) <= 30)
    .sort((a, b) => a.d.localeCompare(b.d));

  return (
    <>
      {running && (
        <div className="timer">
          <span>
            Studying
            <br />
            <strong>{running.title}</strong>
          </span>
          <b>{clock}</b>
          <button className="btn sm" onClick={() => void stopTimer()}>
            Stop &amp; log
          </button>
        </div>
      )}

      <section className="hero">
        <div className="slab">
          <div className="lbl">Total invested</div>
          <div className="big">{formatMoney(s.total, cur)}</div>
          <div className="small" style={{ marginTop: 6 }}>
            {list.length} resource{list.length > 1 ? 's' : ''} · {formatMoney(s.thisYear, cur)} spent in {today.slice(0, 4)}
          </div>
        </div>
        <div className="kpis">
          <div className="kpi">
            <b>{Math.round(s.usedPct)}%</b>
            <span>of your money put to use</span>
          </div>
          <div className="kpi">
            <b>{formatMinutes(s.minutes)}</b>
            <span>time logged</span>
          </div>
          <div className="kpi">
            <b>{s.costPerHour ? formatMoney(s.costPerHour, cur) : '—'}</b>
            <span>cost per hour</span>
          </div>
        </div>
      </section>

      <h2>Where your money sits</h2>
      <UseMeter list={list} />
      <p className="small mut" style={{ margin: '8px 0 0' }}>
        Each block is one purchase, wider when it cost more. The dark fill is how much of it you've used. Tap a block to open it.
      </p>

      {going.length > 0 && (
        <>
          <h2>Continue</h2>
          <div className="list">
            {going.map((r) => (
              <ResourceRow
                key={r.id}
                r={r}
                cur={cur}
                sub={`${r.platform || r.category} · ${formatMinutes(minutes(r))} logged`}
                actions={
                  <>
                    <button className="btn sm" onClick={() => void logMinutes(r, 15)}>
                      +15 min
                    </button>
                    <button className="btn sm" onClick={() => void logMinutes(r, 30)}>
                      +30 min
                    </button>
                    <button className="btn sm yellow" onClick={() => void toggleTimer(r.id)}>
                      {timer?.id === r.id ? 'Stop timer' : 'Start timer'}
                    </button>
                  </>
                }
              />
            ))}
          </div>
        </>
      )}

      {dusty.length > 0 && (
        <>
          <h2>Gathering dust</h2>
          <div className="list">
            {dusty.map((r) => (
              <ResourceRow key={r.id} r={r} cur={cur} sub={`No activity for ${idleDays(r, today)} days`} />
            ))}
          </div>
        </>
      )}

      {renewing.length > 0 && (
        <>
          <h2>Renewing soon</h2>
          <div className="list">
            {renewing.map(({ r, d }) => (
              <ResourceRow key={r.id} r={r} cur={cur} sub={`${BILLING_LABEL[r.billing]} · renews ${niceDate(d)} · ${formatMoney(r.cost, cur)}`} />
            ))}
          </div>
        </>
      )}

      {!going.length && !dusty.length && (
        <p className="note" style={{ marginTop: 20 }}>
          Nothing in progress. Open a resource and log your first session to get it moving.
        </p>
      )}
    </>
  );
}
