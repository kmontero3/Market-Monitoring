import clsx from 'clsx';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import { useMarketOverview } from '../../hooks/useMarket';

function ChangeChip({ value }: { value: number }) {
  const pos = value >= 0;
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-sm font-medium tabular-nums',
        pos ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400',
      )}
    >
      {pos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {pos ? '+' : ''}
      {value.toFixed(2)}%
    </span>
  );
}

export function MarketSummaryBar() {
  const { data, isLoading, isError } = useMarketOverview();

  if (isLoading) {
    return (
      <div className="flex h-16 items-center justify-center rounded-lg border border-slate-700 bg-slate-800">
        <LoadingSpinner />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex h-16 items-center justify-center rounded-lg border border-red-900/40 bg-slate-800 text-sm text-red-400">
        Failed to load market data
      </div>
    );
  }

  const spPos = data.sp500.change_pct >= 0;
  const vixPos = data.vix.change >= 0;

  return (
    <div className="flex flex-wrap items-center gap-6 rounded-lg border border-slate-700 bg-slate-800 px-5 py-3">
      {/* S&P 500 */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-slate-400">
          <TrendingUp className="h-4 w-4" />
          <span className="text-xs font-medium uppercase tracking-wider">S&P 500</span>
        </div>
        <span
          className={clsx(
            'text-xl font-bold tabular-nums',
            spPos ? 'text-slate-100' : 'text-slate-100',
          )}
        >
          {data.sp500.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </span>
        <ChangeChip value={data.sp500.change_pct} />
        <span className={clsx('text-sm tabular-nums', spPos ? 'text-green-400' : 'text-red-400')}>
          ({spPos ? '+' : ''}
          {data.sp500.change_abs.toFixed(2)})
        </span>
      </div>

      <div className="h-6 w-px bg-slate-700" />

      {/* VIX */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-slate-400">
          <Activity className="h-4 w-4" />
          <span className="text-xs font-medium uppercase tracking-wider">VIX</span>
        </div>
        <span
          className={clsx(
            'text-xl font-bold tabular-nums',
            data.vix.level > 30
              ? 'text-red-400'
              : data.vix.level > 20
                ? 'text-amber-400'
                : 'text-green-400',
          )}
        >
          {data.vix.level.toFixed(2)}
        </span>
        <span className={clsx('text-sm tabular-nums', vixPos ? 'text-red-400' : 'text-green-400')}>
          {vixPos ? '+' : ''}
          {data.vix.change.toFixed(2)}
        </span>
      </div>

      <div className="ml-auto text-xs text-slate-500">
        Auto-refreshes every 5 min
      </div>
    </div>
  );
}
