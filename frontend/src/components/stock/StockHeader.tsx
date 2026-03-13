import clsx from 'clsx';
import { TrendingUp, TrendingDown, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { StockSummary } from '../../types';
import { CardSkeleton } from '../shared/LoadingSpinner';

interface Props {
  data?: StockSummary;
  isLoading: boolean;
  isError: boolean;
}

function fmt(n: number) {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtVol(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString();
}

export function StockHeader({ data, isLoading, isError }: Props) {
  const navigate = useNavigate();
  const pos = data ? data.change_pct >= 0 : true;

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-4">
      <button
        onClick={() => navigate(-1)}
        className="mb-3 flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300"
      >
        <ArrowLeft className="h-3 w-3" />
        Back
      </button>

      {isLoading && <CardSkeleton rows={2} />}
      {isError && <p className="text-sm text-red-400">Failed to load stock data</p>}

      {data && (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-slate-100">{data.ticker}</span>
              <span className="text-sm text-slate-400">{data.name}</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <span className="text-3xl font-bold tabular-nums text-slate-100">
                ${fmt(data.price)}
              </span>
              <span
                className={clsx(
                  'flex items-center gap-1 rounded px-2 py-0.5 text-sm font-medium tabular-nums',
                  pos ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400',
                )}
              >
                {pos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {pos ? '+' : ''}
                {data.change_abs.toFixed(2)} ({pos ? '+' : ''}
                {data.change_pct.toFixed(2)}%)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
            <div className="text-slate-500">52W High</div>
            <div className="tabular-nums text-slate-200">${fmt(data.high_52w)}</div>
            <div className="text-slate-500">52W Low</div>
            <div className="tabular-nums text-slate-200">${fmt(data.low_52w)}</div>
            <div className="text-slate-500">Volume</div>
            <div className="tabular-nums text-slate-200">{fmtVol(data.volume)}</div>
            <div className="text-slate-500">Avg Vol (20D)</div>
            <div className="tabular-nums text-slate-200">{fmtVol(data.avg_volume_20d)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
