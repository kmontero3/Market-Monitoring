import clsx from 'clsx';
import type { InsiderTransaction } from '../../types';
import { CardSkeleton } from '../shared/LoadingSpinner';

interface Props {
  data?: InsiderTransaction[];
  isLoading: boolean;
  isError: boolean;
}

function fmtDollars(n: number) {
  if (Math.abs(n) >= 1_000_000)
    return `$${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toFixed(2)}`;
}

export function InsiderFeed({ data, isLoading, isError }: Props) {
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">Insider Transactions</h2>
      </div>

      {isLoading && <div className="p-4"><CardSkeleton rows={5} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load insider data</p>}
      {data && data.length === 0 && (
        <p className="p-4 text-sm text-slate-500">No recent insider transactions</p>
      )}

      {data && data.length > 0 && (
        <ul className="divide-y divide-slate-700/30 max-h-[360px] overflow-y-auto">
          {data.map((t, i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-2.5">
              <span
                className={clsx(
                  'w-12 shrink-0 rounded px-1.5 py-0.5 text-center text-xs font-bold',
                  t.is_buy
                    ? 'bg-green-900/50 text-green-400'
                    : 'bg-red-900/50 text-red-400',
                )}
              >
                {t.is_buy ? 'BUY' : 'SELL'}
              </span>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm text-slate-200">{t.name || 'Unknown'}</p>
                <p className="text-xs text-slate-500">{t.transaction_date}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm tabular-nums text-slate-200">
                  {t.shares > 0
                    ? `${t.shares.toLocaleString()} sh`
                    : '—'}
                </p>
                <p className="text-xs tabular-nums text-slate-500">
                  {t.price_per_share > 0
                    ? `@ ${fmtDollars(t.price_per_share)}`
                    : ''}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
