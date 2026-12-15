import type { ReactNode } from 'react';
import { formatMoney, progressOf, spent } from '../domain/calc';
import { STATUS_LABEL, type Resource } from '../domain/types';
import { useUI } from '../ui/UIContext';

interface Props {
  r: Resource;
  cur: string;
  sub: ReactNode;
  actions?: ReactNode;
}

/** A tappable card: title, amount spent, a context line, status and progress. */
export function ResourceRow({ r, cur, sub, actions }: Props) {
  const { openDetail } = useUI();
  const open = () => openDetail(r.id);
  return (
    <div
      className="row"
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          open();
        }
      }}
    >
      <span className="t">{r.title}</span>
      <span className="amt">{formatMoney(spent(r), cur)}</span>
      <span className="s">{sub}</span>
      <span className={`pill ${r.status}`}>{STATUS_LABEL[r.status]}</span>
      <span className="bar">
        <i style={{ width: `${progressOf(r)}%` }} />
      </span>
      {actions && (
        <span className="acts" onClick={(e) => e.stopPropagation()}>
          {actions}
        </span>
      )}
    </div>
  );
}
