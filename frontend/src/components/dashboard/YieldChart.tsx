import { useEffect, useRef, useState } from 'react';
import { createChart, ColorType, LineStyle, type IChartApi, type ISeriesApi, type Time } from 'lightweight-charts';
import clsx from 'clsx';
import { useYields } from '../../hooks/useMarket';
import { TimeframeToggle } from '../shared/TimeframeToggle';
import { CardSkeleton } from '../shared/LoadingSpinner';

const PERIODS = ['1mo', '3mo', '6mo', '1y', '2y'];

const CHART_OPTS = {
  layout: {
    background: { type: ColorType.Solid, color: '#1e293b' },
    textColor: '#94a3b8',
  },
  grid: {
    vertLines: { color: '#1e293b' },
    horzLines: { color: '#334155' },
  },
  rightPriceScale: {
    borderColor: '#334155',
  },
  timeScale: {
    borderColor: '#334155',
    fixLeftEdge: true,
    fixRightEdge: true,
  },
  crosshair: {
    vertLine: { color: '#475569', style: LineStyle.Dashed },
    horzLine: { color: '#475569', style: LineStyle.Dashed },
  },
};

export function YieldChart() {
  const [period, setPeriod] = useState('3mo');
  const [show2Y, setShow2Y] = useState(true);
  const [show10Y, setShow10Y] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const series2yRef = useRef<ISeriesApi<'Line'> | null>(null);
  const series10yRef = useRef<ISeriesApi<'Line'> | null>(null);

  const { data, isLoading, isError } = useYields(period);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      ...CHART_OPTS,
      width: containerRef.current.clientWidth,
      height: 220,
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

    // Remove stale series
    if (series2yRef.current) { try { chart.removeSeries(series2yRef.current); } catch { /* */ } series2yRef.current = null; }
    if (series10yRef.current) { try { chart.removeSeries(series10yRef.current); } catch { /* */ } series10yRef.current = null; }

    if (show2Y && data.two_year.length > 0) {
      const s2 = chart.addLineSeries({ color: '#60a5fa', lineWidth: 2, title: '2Y', priceLineVisible: false });
      s2.setData(data.two_year.map((d) => ({ time: d.date as Time, value: d.value })));
      series2yRef.current = s2;
    }

    if (show10Y && data.ten_year.length > 0) {
      const s10 = chart.addLineSeries({ color: '#f59e0b', lineWidth: 2, title: '10Y', priceLineVisible: false });
      s10.setData(data.ten_year.map((d) => ({ time: d.date as Time, value: d.value })));
      series10yRef.current = s10;
    }

    chart.timeScale().fitContent();
  }, [data, show2Y, show10Y]);

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 px-4 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-slate-200">Treasury Yields</h2>
          {data && (
            <div className="flex gap-3 text-xs">
              <button
                onClick={() => setShow2Y(!show2Y)}
                className={clsx(
                  'flex items-center gap-1 rounded px-2 py-0.5 transition-colors',
                  show2Y ? 'bg-blue-900/40 text-blue-400' : 'text-slate-600',
                )}
              >
                <span className="inline-block h-2 w-4 rounded-sm bg-blue-400" />
                2Y {data.latest.two_year != null ? `${data.latest.two_year}%` : ''}
              </button>
              <button
                onClick={() => setShow10Y(!show10Y)}
                className={clsx(
                  'flex items-center gap-1 rounded px-2 py-0.5 transition-colors',
                  show10Y ? 'bg-amber-900/40 text-amber-400' : 'text-slate-600',
                )}
              >
                <span className="inline-block h-2 w-4 rounded-sm bg-amber-400" />
                10Y {data.latest.ten_year != null ? `${data.latest.ten_year}%` : ''}
              </button>
            </div>
          )}
        </div>
        <TimeframeToggle options={PERIODS} value={period} onChange={setPeriod} />
      </div>

      {isLoading && (
        <div className="p-4">
          <CardSkeleton rows={4} />
        </div>
      )}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load yield data</p>}

      <div ref={containerRef} className={clsx('w-full', (isLoading || isError) && 'hidden')} />
    </div>
  );
}
