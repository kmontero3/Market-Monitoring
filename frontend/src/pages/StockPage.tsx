import { useParams } from 'react-router-dom';
import { BarChart2 } from 'lucide-react';
import { SearchBar } from '../components/shared/SearchBar';
import { StockHeader } from '../components/stock/StockHeader';
import { PriceChart } from '../components/stock/PriceChart';
import { TechnicalPanel } from '../components/stock/TechnicalPanel';
import { EarningsTable } from '../components/stock/EarningsTable';
import { InsiderFeed } from '../components/stock/InsiderFeed';
import { AnalystPanel } from '../components/stock/AnalystPanel';
import { NewsFeed } from '../components/stock/NewsFeed';
import { OptionsPanel } from '../components/stock/OptionsPanel';
import {
  useStockSummary,
  useStockTechnicals,
  useStockEarnings,
  useStockInsiders,
  useStockAnalysts,
  useStockNews,
  useStockOptions,
} from '../hooks/useStock';

export function StockPage() {
  const { ticker = '' } = useParams<{ ticker: string }>();
  const upperTicker = ticker.toUpperCase();

  const summary = useStockSummary(upperTicker);
  const technicals = useStockTechnicals(upperTicker);
  const earnings = useStockEarnings(upperTicker);
  const insiders = useStockInsiders(upperTicker);
  const analysts = useStockAnalysts(upperTicker);
  const news = useStockNews(upperTicker);
  const options = useStockOptions(upperTicker);

  return (
    <div className="min-h-screen bg-slate-950 p-4 lg:p-6">
      {/* Header */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-6 w-6 text-blue-500" />
          <h1 className="text-lg font-bold text-slate-100">Market Monitor</h1>
          <span className="text-xs text-slate-500">/ {upperTicker}</span>
        </div>
        <SearchBar />
      </header>

      {/* Stock header */}
      <div className="mb-4">
        <StockHeader
          data={summary.data}
          isLoading={summary.isLoading}
          isError={summary.isError}
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Price chart (full width) */}
        <div className="lg:col-span-3">
          <PriceChart ticker={upperTicker} />
        </div>

        {/* Technicals */}
        <div className="lg:col-span-1">
          <TechnicalPanel
            data={technicals.data}
            isLoading={technicals.isLoading}
            isError={technicals.isError}
          />
        </div>

        {/* Options */}
        <div className="lg:col-span-2">
          <OptionsPanel
            data={options.data}
            isLoading={options.isLoading}
            isError={options.isError}
          />
        </div>

        {/* Earnings */}
        <div className="lg:col-span-1">
          <EarningsTable
            data={earnings.data}
            isLoading={earnings.isLoading}
            isError={earnings.isError}
          />
        </div>

        {/* Insiders */}
        <div className="lg:col-span-1">
          <InsiderFeed
            data={insiders.data}
            isLoading={insiders.isLoading}
            isError={insiders.isError}
          />
        </div>

        {/* Analysts */}
        <div className="lg:col-span-1">
          <AnalystPanel
            data={analysts.data}
            isLoading={analysts.isLoading}
            isError={analysts.isError}
          />
        </div>

        {/* News (full width) */}
        <div className="lg:col-span-3">
          <NewsFeed
            data={news.data}
            isLoading={news.isLoading}
            isError={news.isError}
          />
        </div>
      </div>
    </div>
  );
}
