import clsx from 'clsx';
import type { EarningsSurprise } from '../../types';
import { CardSkeleton } from '../shared/LoadingSpinner';

interface Props {
  data?: EarningsSurprise[];
  isLoading: boolean;
  isError: boolean;
}

export function EarningsTable({ data, isLoading, isError }: Props) {
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">Earnings Surprises</h2>
      </div>

      {isLoading && <div className="p-4"><CardSkeleton rows={4} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load earnings data</p>}
      {data && data.length === 0 && (
        <p className="p-4 text-sm text-slate-500">No earnings data available</p>
      )}

      {data && data.length > 0 && (
        <div className="max-h-[360px] overflow-y-auto">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/60 text-left text-xs text-slate-500">
                <th className="py-2 pl-4 font-medium">Period</th>
                <th className="py-2 text-right font-medium">Estimate</th>
                <th className="py-2 text-right font-medium">Actual</th>
                <th className="py-2 pr-4 text-right font-medium">Surprise</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => {
                const beat =
                  row.surprise_percent != null ? row.surprise_percent >= 0 : null;
                return (
                  <tr
                    key={i}
                    className="border-b border-slate-700/30 last:border-0"
                  >
                    <td className="py-2 pl-4 text-slate-300">{row.period}</td>
                    <td className="py-2 text-right tabular-nums text-slate-400">
                      {row.estimate != null ? row.estimate.toFixed(2) : '—'}
                    </td>
                    <td className="py-2 text-right tabular-nums text-slate-200">
                      {row.actual != null ? row.actual.toFixed(2) : '—'}
                    </td>
                    <td className="py-2 pr-4 text-right">
                      {row.surprise_percent != null ? (
                        <span
                          className={clsx(
                            'rounded px-1.5 py-0.5 text-xs font-medium tabular-nums',
                            beat
                              ? 'bg-green-900/40 text-green-400'
                              : 'bg-red-900/40 text-red-400',
                          )}
                        >
                          {beat ? '+' : ''}{row.surprise_percent.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
