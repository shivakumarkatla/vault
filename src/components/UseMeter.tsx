import { progressOf, spent } from '../domain/calc';
import type { Resource } from '../domain/types';
import { useUI } from '../ui/UIContext';

/** One block per purchase: width = money spent, dark fill = how much of it has been used. */
export function UseMeter({ list }: { list: Resource[] }) {
  const { openDetail } = useUI();
  const items = list.map((r) => ({ r, s: spent(r) })).sort((a, b) => b.s - a.s);
  const total = items.reduce((t, x) => t + x.s, 0);
  return (
    <div className="meter" role="group" aria-label="Your purchases, sized by cost and filled by use">
      {items.map(({ r, s }) => (
        <button
          key={r.id}
          className="seg"
          style={{ flexGrow: Math.max(s, total * 0.012) || 1 }}
          onClick={() => openDetail(r.id)}
          aria-label={`${r.title}, ${progressOf(r)}% used`}
          title={r.title}
        >
          <i style={{ height: `${progressOf(r)}%` }} />
        </button>
      ))}
    </div>
  );
}

/** Static illustration for the empty state. */
export function MeterIllustration() {
  return (
    <div className="meter" aria-hidden="true">
      {[70, 30, 100, 12, 55, 0].map((h, i) => (
        <span key={i} className="seg" style={{ flexGrow: h + 20 }}>
          <i style={{ height: `${h}%` }} />
        </span>
      ))}
    </div>
  );
}
