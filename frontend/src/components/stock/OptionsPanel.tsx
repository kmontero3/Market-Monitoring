import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import clsx from 'clsx';
import type { OptionsData } from '../../types';
import { CardSkeleton } from '../shared/LoadingSpinner';

interface Props {
  data?: OptionsData;
  isLoading: boolean;
  isError: boolean;
}

function PCRBadge({ ratio }: { ratio: number | null }) {
  if (ratio == null) return <span className="text-slate-500">N/A</span>;
  const sentiment =
    ratio > 1.2
      ? { label: 'Bearish', cls: 'text-red-400 bg-red-900/40' }
      : ratio < 0.7
        ? { label: 'Bullish', cls: 'text-green-400 bg-green-900/40' }
        : { label: 'Neutral', cls: 'text-amber-400 bg-amber-900/40' };

  return (
    <div className="flex items-center gap-2">
      <span className="text-2xl font-bold tabular-nums text-slate-100">{ratio.toFixed(3)}</span>
      <span className={clsx('rounded px-2 py-0.5 text-xs font-medium', sentiment.cls)}>
        {sentiment.label}
      </span>
    </div>
  );
}

export function OptionsPanel({ data, isLoading, isError }: Props) {
  const chartData = (data?.expirations ?? []).map((e) => ({
    exp: e.expiration,
    Calls: e.call_volume,
    Puts: e.put_volume,
    'Call OI': e.call_open_interest,
    'Put OI': e.put_open_interest,
  }));

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">Options Flow</h2>
      </div>

      {isLoading && <div className="p-4"><CardSkeleton rows={4} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load options data</p>}
      {data && data.expirations.length === 0 && (
        <p className="p-4 text-sm text-slate-500">No options data available</p>
      )}

      {data && data.expirations.length > 0 && (
        <div className="space-y-4 p-4">
          {/* P/C Ratios */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-1 text-xs text-slate-500">Put/Call Ratio (Volume)</p>
              <PCRBadge ratio={data.put_call_ratio_volume} />
            </div>
            <div>
              <p className="mb-1 text-xs text-slate-500">Put/Call Ratio (OI)</p>
              <PCRBadge ratio={data.put_call_ratio_oi} />
            </div>
          </div>

          {/* ATM IV per expiration */}
          {data.expirations.some((e) => e.atm_iv_pct != null) && (
            <div>
              <p className="mb-2 text-xs text-slate-500">ATM Implied Volatility by Expiration</p>
              <div className="flex flex-wrap gap-2">
                {data.expirations.map((e) => (
                  <div key={e.expiration} className="rounded border border-slate-700 px-3 py-1.5 text-center">
                    <div className="text-xs text-slate-500">{e.expiration}</div>
                    <div className="tabular-nums text-sm font-medium text-blue-300">
                      {e.atm_iv_pct != null ? `${e.atm_iv_pct.toFixed(1)}%` : '—'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Volume comparison chart */}
          {chartData.length > 0 && (
            <div>
              <p className="mb-2 text-xs text-slate-500">Call vs Put Volume</p>
              <ResponsiveContainer width="100%" height={130}>
                <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <XAxis
                    dataKey="exp"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: 6,
                      fontSize: 11,
                      color: '#f1f5f9',
                    }}
                    formatter={(v: number) => v.toLocaleString()}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                  <Bar dataKey="Calls" fill="#22c55e" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="Puts" fill="#ef4444" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
