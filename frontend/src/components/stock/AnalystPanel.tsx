import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { AnalystData } from '../../types';
import { CardSkeleton } from '../shared/LoadingSpinner';

interface Props {
  data?: AnalystData;
  isLoading: boolean;
  isError: boolean;
}

const COLORS: Record<string, string> = {
  strong_buy: '#16a34a',
  buy: '#22c55e',
  hold: '#f59e0b',
  sell: '#ef4444',
  strong_sell: '#991b1b',
};

export function AnalystPanel({ data, isLoading, isError }: Props) {
  const latestTrend = data?.trends?.[0];
  const totalRatings = latestTrend
    ? latestTrend.strong_buy +
      latestTrend.buy +
      latestTrend.hold +
      latestTrend.sell +
      latestTrend.strong_sell
    : 0;

  const chartData = (data?.trends ?? []).slice(0, 6).map((t) => ({
    name: t.period,
    'Strong Buy': t.strong_buy,
    Buy: t.buy,
    Hold: t.hold,
    Sell: t.sell,
    'Strong Sell': t.strong_sell,
  }));

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">Analyst Ratings</h2>
      </div>

      {isLoading && <div className="p-4"><CardSkeleton rows={4} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load analyst data</p>}
      {data && data.trends.length === 0 && (
        <p className="p-4 text-sm text-slate-500">No analyst data available</p>
      )}

      {data && data.trends.length > 0 && (
        <div className="p-4 space-y-4">
          {/* Price target */}
          {data.price_target && (
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded bg-slate-700 p-2">
                <div className="text-slate-500">Low</div>
                <div className="tabular-nums text-slate-200">
                  {data.price_target.low != null ? `$${data.price_target.low.toFixed(2)}` : '—'}
                </div>
              </div>
              <div className="rounded bg-blue-900/40 p-2">
                <div className="text-slate-400">Mean Target</div>
                <div className="tabular-nums font-bold text-blue-300">
                  {data.price_target.mean != null ? `$${data.price_target.mean.toFixed(2)}` : '—'}
                </div>
              </div>
              <div className="rounded bg-slate-700 p-2">
                <div className="text-slate-500">High</div>
                <div className="tabular-nums text-slate-200">
                  {data.price_target.high != null ? `$${data.price_target.high.toFixed(2)}` : '—'}
                </div>
              </div>
            </div>
          )}

          {/* Rating breakdown for latest period */}
          {latestTrend && totalRatings > 0 && (
            <div>
              <p className="mb-2 text-xs text-slate-500">
                Latest period ({latestTrend.period}) — {totalRatings} analysts
              </p>
              <div className="flex gap-1 overflow-hidden rounded h-3">
                {(
                  [
                    ['strong_buy', latestTrend.strong_buy],
                    ['buy', latestTrend.buy],
                    ['hold', latestTrend.hold],
                    ['sell', latestTrend.sell],
                    ['strong_sell', latestTrend.strong_sell],
                  ] as [string, number][]
                )
                  .filter(([, v]) => v > 0)
                  .map(([key, v]) => (
                    <div
                      key={key}
                      style={{
                        width: `${(v / totalRatings) * 100}%`,
                        background: COLORS[key],
                      }}
                      title={`${key.replace('_', ' ')}: ${v}`}
                    />
                  ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                {([
                  ['Strong Buy', latestTrend.strong_buy, '#16a34a'],
                  ['Buy', latestTrend.buy, '#22c55e'],
                  ['Hold', latestTrend.hold, '#f59e0b'],
                  ['Sell', latestTrend.sell, '#ef4444'],
                  ['Strong Sell', latestTrend.strong_sell, '#991b1b'],
                ] as [string, number, string][]).map(([label, v, color]) => (
                  <span key={label} className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />
                    {label}: {v}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Historical trend chart */}
          {chartData.length > 1 && (
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={[...chartData].reverse()} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 6, fontSize: 11, color: '#f1f5f9' }}
                />
                <Bar dataKey="Strong Buy" fill="#16a34a" stackId="a" />
                <Bar dataKey="Buy" fill="#22c55e" stackId="a" />
                <Bar dataKey="Hold" fill="#f59e0b" stackId="a" />
                <Bar dataKey="Sell" fill="#ef4444" stackId="a" />
                <Bar dataKey="Strong Sell" fill="#991b1b" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
}
