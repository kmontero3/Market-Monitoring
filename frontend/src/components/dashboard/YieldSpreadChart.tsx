import { useEffect, useRef, useState } from 'react';
import { createChart, ColorType, LineStyle, type IChartApi, type ISeriesApi, type Time } from 'lightweight-charts';
import clsx from 'clsx';
import { useYieldSpread } from '../../hooks/useMarket';
import { TimeframeToggle } from '../shared/TimeframeToggle';
import { CardSkeleton } from '../shared/LoadingSpinner';

const PERIODS = ['1mo', '3mo', '6mo', '1y', '2y'];

export function YieldSpreadChart() {
  const [period, setPeriod] = useState('3mo');
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);

  const { data, isLoading, isError } = useYieldSpread(period);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#1e293b' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: '#1e293b' },
        horzLines: { color: '#334155' },
      },
      rightPriceScale: { borderColor: '#334155' },
      timeScale: { borderColor: '#334155', fixLeftEdge: true, fixRightEdge: true },
      crosshair: {
        vertLine: { color: '#475569', style: LineStyle.Dashed },
        horzLine: { color: '#475569', style: LineStyle.Dashed },
      },
      width: containerRef.current.clientWidth,
      height: 180,
    });
    chartRef.current = chart;

    const observer = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !data) return;

    if (seriesRef.current) { try { chart.removeSeries(seriesRef.current); } catch { /* */ } seriesRef.current = null; }

    const series = chart.addLineSeries({
      color: data.is_inverted ? '#ef4444' : '#34d399',
      lineWidth: 2,
      priceLineVisible: false,
    });
    series.setData(data.spread.map((d) => ({ time: d.date as Time, value: d.value })));
    series.createPriceLine({ price: 0, color: '#94a3b8', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: '0' });
    seriesRef.current = series;
    chart.timeScale().fitContent();
  }, [data]);

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 px-4 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-slate-200">Yield Curve Spread (10Y–2Y)</h2>
          {data && (
            <span
              className={clsx(
                'rounded px-2 py-0.5 text-xs font-medium tabular-nums',
                data.is_inverted
                  ? 'bg-red-900/40 text-red-400'
                  : 'bg-green-900/40 text-green-400',
              )}
            >
              {data.latest >= 0 ? '+' : ''}
              {data.latest.toFixed(3)}% {data.is_inverted ? '(inverted)' : ''}
            </span>
          )}
        </div>
        <TimeframeToggle options={PERIODS} value={period} onChange={setPeriod} />
      </div>

      {isLoading && <div className="p-4"><CardSkeleton rows={3} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load spread data</p>}
      <div ref={containerRef} className={clsx('w-full', (isLoading || isError) && 'hidden')} />
    </div>
  );
}
