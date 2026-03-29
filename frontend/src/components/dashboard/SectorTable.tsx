import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { useSectors } from '../../hooks/useMarket';
import { TimeframeToggle } from '../shared/TimeframeToggle';
import { CardSkeleton } from '../shared/LoadingSpinner';

const TIMEFRAMES = ['1d', '1w', '1m', '3m'];
const TF_LABELS: Record<string, string> = {
  '1d': '1D',
  '1w': '1W',
  '1m': '1M',
  '3m': '3M',
};

function Bar({ pct }: { pct: number }) {
  const clamped = Math.min(Math.abs(pct), 10);
  const pctWidth = (clamped / 10) * 100;
  return (
    <div className="flex h-4 w-28 items-center">
      {pct >= 0 ? (
        <div className="flex-1">
          <div
            className="h-2 rounded-sm bg-green-500/70 transition-all duration-300"
            style={{ width: `${pctWidth}%` }}
          />
        </div>
      ) : (
        <div className="flex flex-1 justify-end">
          <div
            className="h-2 rounded-sm bg-red-500/70 transition-all duration-300"
            style={{ width: `${pctWidth}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function SectorTable() {
  const [timeframe, setTimeframe] = useState('1d');
  const { data, isLoading, isError } = useSectors(timeframe);
  const navigate = useNavigate();

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">Sector Performance</h2>
        <TimeframeToggle
          options={TIMEFRAMES}
          value={timeframe}
          onChange={setTimeframe}
          labels={TF_LABELS}
        />
      </div>

      {isLoading && (
        <div className="p-4">
          <CardSkeleton rows={11} />
        </div>
      )}

      {isError && (
        <p className="p-4 text-sm text-red-400">Failed to load sector data</p>
      )}

      {data && (
        <div className="overflow-x-auto max-h-[440px] overflow-y-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-700/60 text-left text-xs text-slate-500">
              <th className="py-2 pl-4 font-medium">#</th>
              <th className="py-2 font-medium">Sector</th>
              <th className="py-2 font-medium">ETF</th>
              <th className="py-2 text-right font-medium">Price</th>
              <th className="py-2 pr-4 text-right font-medium">Return</th>
              <th className="py-2 pr-4 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {data.map((sector) => (
              <tr
                key={sector.ticker}
                onClick={() => navigate(`/stock/${sector.ticker}`)}
                className="cursor-pointer border-b border-slate-700/30 transition-colors hover:bg-slate-700/40 last:border-0"
              >
                <td className="py-2 pl-4 text-slate-500">{sector.rank}</td>
                <td className="py-2 font-medium text-slate-200">{sector.name}</td>
                <td className="py-2">
                  <span className="rounded bg-slate-700 px-1.5 py-0.5 text-xs text-blue-400">
                    {sector.ticker}
                  </span>
                </td>
                <td className="py-2 text-right tabular-nums text-slate-300">
                  ${sector.price.toFixed(2)}
                </td>
                <td
                  className={clsx(
                    'py-2 pr-4 text-right tabular-nums font-medium',
                    sector.change_pct >= 0 ? 'text-green-400' : 'text-red-400',
                  )}
                >
                  {sector.change_pct >= 0 ? '+' : ''}
                  {sector.change_pct.toFixed(2)}%
                </td>
                <td className="py-2 pr-4">
                  <Bar pct={sector.change_pct} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
