import { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from 'lightweight-charts';
import clsx from 'clsx';
import { useStockOHLCV } from '../../hooks/useStock';
import { TimeframeToggle } from '../shared/TimeframeToggle';
import { CardSkeleton } from '../shared/LoadingSpinner';

const PERIODS = ['1mo', '3mo', '6mo', '1y', '2y'];

const PERIOD_LABELS: Record<string, string> = {
  '1mo': '1M',
  '3mo': '3M',
  '6mo': '6M',
  '1y': '1Y',
  '2y': '2Y',
};

interface Props {
  ticker: string;
}

export function PriceChart({ ticker }: Props) {
  const [period, setPeriod] = useState('3mo');
  const [chartType, setChartType] = useState<'candle' | 'line'>('candle');
  const containerRef = useRef<HTMLDivElement>(null);
  const volContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const volChartRef = useRef<IChartApi | null>(null);
  const priceSeriesRef = useRef<ISeriesApi<'Candlestick'> | ISeriesApi<'Line'> | null>(null);
  const volSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);

  const { data, isLoading, isError } = useStockOHLCV(ticker, period);

  // Create charts once
  useEffect(() => {
    if (!containerRef.current || !volContainerRef.current) return;

    const baseOpts = {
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
    };

    const priceChart = createChart(containerRef.current, {
      ...baseOpts,
      width: containerRef.current.clientWidth,
      height: 280,
    });
    chartRef.current = priceChart;

    const volChart = createChart(volContainerRef.current, {
      ...baseOpts,
      width: volContainerRef.current.clientWidth,
      height: 80,
    });
    volChartRef.current = volChart;

    const observer = new ResizeObserver(() => {
      if (containerRef.current) priceChart.applyOptions({ width: containerRef.current.clientWidth });
      if (volContainerRef.current) volChart.applyOptions({ width: volContainerRef.current.clientWidth });
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      priceChart.remove();
      volChart.remove();
      chartRef.current = null;
      volChartRef.current = null;
    };
  }, []);

  // Update data
  useEffect(() => {
    const chart = chartRef.current;
    const volChart = volChartRef.current;
    if (!chart || !volChart || !data?.length) return;

    // Remove stale series
    if (priceSeriesRef.current) { try { chart.removeSeries(priceSeriesRef.current); } catch { /* */ } priceSeriesRef.current = null; }
    if (volSeriesRef.current) { try { volChart.removeSeries(volSeriesRef.current); } catch { /* */ } volSeriesRef.current = null; }

    const priceData = data.map((d) => ({
      time: d.time as Time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));

    const lineData = data.map((d) => ({ time: d.time as Time, value: d.close }));

    const volData = data.map((d) => ({
      time: d.time as Time,
      value: d.volume,
      color: d.close >= d.open ? '#16a34a50' : '#dc262650',
    }));

    if (chartType === 'candle') {
      const series = chart.addCandlestickSeries({
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderUpColor: '#22c55e',
        borderDownColor: '#ef4444',
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
      });
      series.setData(priceData);
      priceSeriesRef.current = series;
    } else {
      const series = chart.addLineSeries({ color: '#60a5fa', lineWidth: 2, priceLineVisible: false });
      series.setData(lineData);
      priceSeriesRef.current = series;
    }

    const volSeries = volChart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volSeries.setData(volData);
    volSeriesRef.current = volSeries;

    chart.timeScale().fitContent();
    volChart.timeScale().fitContent();
  }, [data, chartType]);

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-200">Price Chart</h2>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 rounded-md border border-slate-700 bg-slate-900 p-0.5">
            {(['candle', 'line'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setChartType(t)}
                className={clsx(
                  'rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                  chartType === t
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200',
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <TimeframeToggle options={PERIODS} value={period} onChange={setPeriod} labels={PERIOD_LABELS} />
        </div>
      </div>

      {isLoading && <div className="p-4"><CardSkeleton rows={6} /></div>}
      {isError && <p className="p-4 text-sm text-red-400">Failed to load price data</p>}

      <div className={clsx((isLoading || isError) && 'hidden')}>
        <div ref={containerRef} className="w-full" />
        <div ref={volContainerRef} className="w-full border-t border-slate-700/50" />
      </div>
    </div>
  );
}
