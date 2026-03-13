import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import clsx from 'clsx';
import { usePCE } from '../../hooks/useMarket';
import { CardSkeleton } from '../shared/LoadingSpinner';

export function PCECard() {
  const { data, isLoading, isError } = usePCE();

  const accent =
    data?.latest_yoy != null
      ? data.latest_yoy > 3
        ? 'text-red-400'
        : data.latest_yoy > 2
          ? 'text-amber-400'
          : 'text-green-400'
      : 'text-slate-300';

  const chartData = (data?.history ?? []).slice(-24); // last 2 years

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">Core PCE (YoY)</h2>
        {data?.latest_date && (
          <p className="text-xs text-slate-500">
            Last release: {data.latest_date}
          </p>
        )}
      </div>

      {isLoading && <div className="p-4"><CardSkeleton rows={3} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load PCE data</p>}

      {data && (
        <div className="px-4 pb-4 pt-3">
          <div className="mb-3 flex items-end gap-2">
            <span className={clsx('text-3xl font-bold tabular-nums', accent)}>
              {data.latest_yoy != null ? `${data.latest_yoy.toFixed(2)}%` : '—'}
            </span>
            <span className="mb-1 text-xs text-slate-500">Fed target: 2.0%</span>
          </div>
          <ResponsiveContainer width="100%" height={100}>
            <LineChart data={chartData}>
              <XAxis
                dataKey="date"
                tick={false}
                axisLine={false}
                tickLine={false}
              />
              <YAxis hide domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '6px',
                  fontSize: '12px',
                  color: '#f1f5f9',
                }}
                formatter={(v: number) => [`${v.toFixed(2)}%`, 'Core PCE YoY']}
                labelFormatter={(l) => l}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
