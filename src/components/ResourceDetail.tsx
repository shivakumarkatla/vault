import { useEffect, useState } from 'react';
import { costPerHour, formatMinutes, formatMoney, isSubscription, minutes, nextRenewal, progressOf, spent } from '../domain/calc';
import { niceDate, todayIso } from '../domain/dates';
import { BILLING_LABEL, STATUS_LABEL, type Resource, type Status } from '../domain/types';
import { deleteResource, restoreResource, saveResource } from '../data/repo';
import { timerStore, useElapsed, useTimer } from '../ui/timer';
import { useActions } from '../ui/useActions';
import { useUI } from '../ui/UIContext';

export function ResourceDetail({ r, cur }: { r: Resource; cur: string }) {
  const { closeSheet, openForm, confirm, toast } = useUI();
  const { logMinutes, toggleTimer } = useActions();
  const timer = useTimer();
  const running = timer?.id === r.id;
  const clock = useElapsed(running ? timer?.start : undefined);

  const [prog, setProg] = useState(progressOf(r));
  const [notes, setNotes] = useState(r.notes);
  const [custom, setCustom] = useState({ m: '25', d: todayIso(), n: '' });
  useEffect(() => {
    setProg(progressOf(r));
  }, [r]);
  useEffect(() => {
    setNotes(r.notes);
  }, [r.id, r.notes]);

  const renew = nextRenewal(r);
  const cph = costPerHour(r);
  const url = /^https:\/\//i.test(r.url) ? r.url : '';
  const sessions = r.sessions
    .map((s, i) => ({ s, i }))
    .sort((a, b) => b.s.d.localeCompare(a.s.d))
    .slice(0, 30);

  const update = (patch: Partial<Resource>) => saveResource({ ...r, ...patch });

  function commitProgress(v: number) {
    let status: Status = r.status;
    if (v >= 100) status = 'done';
    else if (r.status === 'done') status = 'doing';
    else if (v > 0 && r.status === 'todo') status = 'doing';
    void update({ progress: v, status });
  }

  async function remove() {
    if (!(await confirm(`Delete “${r.title}” and all its sessions?`))) return;
    closeSheet();
    if (timerStore.get()?.id === r.id) timerStore.set(null);
    await deleteResource(r.id);
    toast('Deleted', () => void restoreResource(r));
  }

  function removeSession(i: number) {
    const old = r.sessions[i];
    void update({ sessions: r.sessions.filter((_, j) => j !== i) });
    if (old) toast('Session removed', () => void update({ sessions: [...r.sessions] }));
  }

  return (
    <>
      <div className="sh">
        <h3>{r.title}</h3>
        <button className="x" onClick={closeSheet} aria-label="Close">
          ×
        </button>
      </div>
      <p className="mut" style={{ margin: '6px 0 0' }}>
        {[r.category, r.platform, BILLING_LABEL[r.billing], `bought ${niceDate(r.purchased)}`].filter(Boolean).join(' · ')}
      </p>
      {url && (
        <p style={{ margin: '6px 0 0' }}>
          <a className="lnk" href={url} target="_blank" rel="noopener noreferrer">
            Open resource ↗
          </a>
        </p>
      )}

      <div className="stats">
        <div className="kpi">
          <b>{formatMoney(spent(r), cur)}</b>
          <span>{isSubscription(r) ? 'paid so far' : 'paid'}</span>
        </div>
        <div className="kpi">
          <b>{formatMinutes(minutes(r))}</b>
          <span>logged{r.estHours ? ` of ~${r.estHours}h` : ''}</span>
        </div>
        <div className="kpi">
          <b>{cph ? formatMoney(cph, cur) : '—'}</b>
          <span>cost per hour</span>
        </div>
        <div className="kpi">
          <b>{renew ? niceDate(renew) : r.endDate ? 'Stopped' : '—'}</b>
          <span>{isSubscription(r) ? 'next renewal' : 'no renewal'}</span>
        </div>
      </div>

      {running && (
        <div className="timer">
          <span>Timer running</span>
          <b>{clock}</b>
          <button className="btn sm" onClick={() => void toggleTimer(r.id)}>
            Stop &amp; log
          </button>
        </div>
      )}

      <div className="g2">
        <label>
          Status
          <select
            value={r.status}
            onChange={(e) => {
              const status = e.target.value as Status;
              void update({ status, ...(status === 'done' ? { progress: 100 } : {}) });
            }}
          >
            {Object.entries(STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Progress: {prog}%
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={prog}
            onChange={(e) => setProg(Number(e.target.value))}
            onPointerUp={() => commitProgress(prog)}
            onKeyUp={() => commitProgress(prog)}
            aria-label="Progress"
          />
        </label>
      </div>

      <h2>Log time</h2>
      <div className="btnrow">
        {[15, 30, 45, 60].map((m) => (
          <button key={m} className="btn sm" onClick={() => void logMinutes(r, m)}>
            +{m} min
          </button>
        ))}
        <button className="btn sm yellow" onClick={() => void toggleTimer(r.id)}>
          {running ? 'Stop timer' : 'Start timer'}
        </button>
      </div>
      <details style={{ marginTop: 10 }}>
        <summary>Log a custom session</summary>
        <div className="form" style={{ marginTop: 10 }}>
          <div className="g2">
            <label>
              Minutes
              <input type="number" min={1} inputMode="numeric" value={custom.m} onChange={(e) => setCustom({ ...custom, m: e.target.value })} />
            </label>
            <label>
              Date
              <input type="date" max={todayIso()} value={custom.d} onChange={(e) => setCustom({ ...custom, d: e.target.value })} />
            </label>
          </div>
          <label>
            What did you cover? (optional)
            <input maxLength={140} value={custom.n} onChange={(e) => setCustom({ ...custom, n: e.target.value })} />
          </label>
          <button
            className="btn primary"
            onClick={() => {
              void logMinutes(r, Number(custom.m), custom.d || todayIso(), custom.n.trim() || undefined);
              setCustom({ m: '25', d: todayIso(), n: '' });
            }}
          >
            Add session
          </button>
        </div>
      </details>

      <h2>Worth it?</h2>
      <div className="stars">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} className={r.rating >= i ? 'on' : ''} aria-label={`${i} star${i > 1 ? 's' : ''}`} aria-pressed={r.rating === i} onClick={() => void update({ rating: r.rating === i ? 0 : i })}>
            ★
          </button>
        ))}
      </div>

      <h2>Notes</h2>
      <textarea
        value={notes}
        placeholder="Key takeaways, where you stopped, what to do next"
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => notes !== r.notes && void update({ notes: notes.slice(0, 5000) })}
      />

      {sessions.length > 0 && (
        <>
          <h2>Sessions</h2>
          {sessions.map(({ s, i }) => (
            <div className="sess" key={`${s.d}-${i}`}>
              <span>
                <strong>{niceDate(s.d)}</strong> · {formatMinutes(s.m)}
                {s.n && <span className="mut"> · {s.n}</span>}
              </span>
              <button onClick={() => removeSession(i)} aria-label="Delete session">
                ×
              </button>
            </div>
          ))}
        </>
      )}
      {r.tags && <p className="small mut">Tags: {r.tags}</p>}

      <div className="btnrow" style={{ marginTop: 20 }}>
        <button className="btn" onClick={() => openForm(r.id)}>
          Edit details
        </button>
        <button className="btn danger" onClick={() => void remove()}>
          Delete
        </button>
      </div>
    </>
  );
}
