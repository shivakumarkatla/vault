import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../domain/calc';
import { parseIso } from '../domain/dates';

/** Bar chart of spending per month, drawn at real pixel size. The highest month is highlighted. */
export function MonthChart({ data, cur }: { data: { month: string; amount: number }[]; cur: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w: W, h: H } = size;
  const max = Math.max(1, ...data.map((d) => d.amount));
  const pad = 4;
  const bottom = 24;
  const top = 22;
  const bw = (W - pad * 2) / data.length;
  const narrow = W < 520;

  return (
    <div className="fig" ref={ref}>
      {W > 0 && (
        <svg role="img" aria-label="Spending by month for the last 12 months" viewBox={`0 0 ${W} ${H}`}>
          {data.map((d, i) => {
            const h = ((H - bottom - top) * d.amount) / max;
            const x = pad + i * bw + bw * 0.15;
            const w = bw * 0.7;
            const label = parseIso(`${d.month}-01`).toLocaleDateString(undefined, { month: 'short' });
            const isMax = d.amount === max && d.amount > 0;
            return (
              <g key={d.month}>
                <title>{`${label}: ${formatMoney(d.amount, cur)}`}</title>
                <rect x={x} y={H - bottom - h} width={w} height={d.amount ? Math.max(h, 2) : 0} rx={4} fill={isMax ? '#ffd84a' : 'currentColor'} opacity={isMax ? 1 : 0.85} />
                <text x={x + w / 2} y={H - 6} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.6}>
                  {narrow ? label.slice(0, 1) : label}
                </text>
                {isMax && (
                  <text x={x + w / 2} y={H - bottom - h - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">
                    {formatMoney(d.amount, cur)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
