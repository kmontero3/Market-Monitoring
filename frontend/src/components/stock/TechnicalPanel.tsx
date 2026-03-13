import clsx from 'clsx';
import type { Technicals } from '../../types';
import { CardSkeleton } from '../shared/LoadingSpinner';

interface Props {
  data?: Technicals;
  isLoading: boolean;
  isError: boolean;
}

function RSIGauge({ value }: { value: number }) {
  const pct = value; // 0–100
  const color =
    value >= 70 ? 'bg-red-500' : value <= 30 ? 'bg-green-500' : 'bg-blue-500';
  const label =
    value >= 70 ? 'Overbought' : value <= 30 ? 'Oversold' : 'Neutral';

  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-slate-500">
        <span>0</span>
        <span className="text-slate-300 font-medium">{label}</span>
        <span>100</span>
      </div>
      <div className="relative h-2 w-full rounded-full bg-slate-700">
        <div
          className={clsx('absolute inset-y-0 left-0 rounded-full transition-all', color)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function MARow({
  label,
  ma,
  price,
}: {
  label: string;
  ma: number | null;
  price: number;
}) {
  if (ma == null) return null;
  const above = price > ma;
  return (
    <tr className="border-b border-slate-700/40 last:border-0">
      <td className="py-1.5 text-xs text-slate-400">{label}</td>
      <td className="py-1.5 text-right text-xs tabular-nums text-slate-200">
        ${ma.toFixed(2)}
      </td>
      <td className="py-1.5 text-right">
        <span
          className={clsx(
            'rounded px-1.5 py-0.5 text-[10px] font-medium',
            above ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400',
          )}
        >
          {above ? '▲ Above' : '▼ Below'}
        </span>
      </td>
    </tr>
  );
}

export function TechnicalPanel({ data, isLoading, isError }: Props) {
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">Technical Indicators</h2>
      </div>

      {isLoading && <div className="p-4"><CardSkeleton rows={6} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load technicals</p>}

      {data && (
        <div className="space-y-4 p-4">
          {/* RSI */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">RSI (14)</span>
              <span className="text-lg font-bold tabular-nums text-slate-100">
                {data.rsi_14.toFixed(1)}
              </span>
            </div>
            <RSIGauge value={data.rsi_14} />
          </div>

          {/* Moving Averages */}
          <div>
            <p className="mb-2 text-xs font-medium text-slate-400">Moving Averages</p>
            <table className="w-full">
              <tbody>
                <MARow label="SMA 20" ma={data.sma_20} price={data.price} />
                <MARow label="SMA 50" ma={data.sma_50} price={data.price} />
                <MARow label="SMA 200" ma={data.sma_200} price={data.price} />
                <MARow label="EMA 12" ma={data.ema_12} price={data.price} />
                <MARow label="EMA 26" ma={data.ema_26} price={data.price} />
              </tbody>
            </table>
          </div>

          {/* Bollinger Bands */}
          {data.bb_upper != null && data.bb_lower != null && data.bb_middle != null && (
            <div>
              <p className="mb-2 text-xs font-medium text-slate-400">Bollinger Bands (20, 2σ)</p>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded bg-slate-700 p-2">
                  <div className="text-slate-500">Upper</div>
                  <div className="tabular-nums text-slate-200">${data.bb_upper.toFixed(2)}</div>
                </div>
                <div className="rounded bg-slate-700 p-2">
                  <div className="text-slate-500">Mid</div>
                  <div className="tabular-nums text-slate-200">${data.bb_middle.toFixed(2)}</div>
                </div>
                <div className="rounded bg-slate-700 p-2">
                  <div className="text-slate-500">Lower</div>
                  <div className="tabular-nums text-slate-200">${data.bb_lower.toFixed(2)}</div>
                </div>
              </div>
            </div>
          )}

          {/* ATR & Volume */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded bg-slate-700/50 p-3">
              <div className="text-xs text-slate-500">ATR (14)</div>
              <div className="mt-1 tabular-nums text-sm font-medium text-slate-200">
                ${data.atr_14.toFixed(2)}
              </div>
            </div>
            <div className="rounded bg-slate-700/50 p-3">
              <div className="text-xs text-slate-500">Vol vs Avg</div>
              <div
                className={clsx(
                  'mt-1 text-sm font-medium tabular-nums',
                  data.current_volume > data.volume_20d_avg * 1.5
                    ? 'text-amber-400'
                    : 'text-slate-200',
                )}
              >
                {((data.current_volume / data.volume_20d_avg) * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
