import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { NavBar } from '../components/shared/NavBar';
import { StockHeader } from '../components/stock/StockHeader';
import { PriceChart } from '../components/stock/PriceChart';
import { TechnicalPanel } from '../components/stock/TechnicalPanel';
import { EarningsTable } from '../components/stock/EarningsTable';
import { InsiderFeed } from '../components/stock/InsiderFeed';
import { AnalystPanel } from '../components/stock/AnalystPanel';
import { NewsFeed } from '../components/stock/NewsFeed';
import { OptionsPanel } from '../components/stock/OptionsPanel';
import { FinancialStatements } from '../components/stock/FinancialStatements';
import {
  useStockSummary,
  useStockTechnicals,
  useStockEarnings,
  useStockInsiders,
  useStockAnalysts,
  useStockNews,
  useStockOptions,
  useStockFinancials,
} from '../hooks/useStock';

type StockTab = 'overview' | 'research' | 'news' | 'financials';

const TABS: { id: StockTab; label: string }[] = [
  { id: 'overview',   label: 'Overview'   },
  { id: 'research',   label: 'Research'   },
  { id: 'news',       label: 'News'       },
  { id: 'financials', label: 'Financials' },
];

export function StockPage() {
  const { ticker = '' } = useParams<{ ticker: string }>();
  const upperTicker = ticker.toUpperCase();
  const [activeTab, setActiveTab] = useState<StockTab>('overview');

  const summary    = useStockSummary(upperTicker);
  const technicals = useStockTechnicals(upperTicker);
  const earnings   = useStockEarnings(upperTicker);
  const insiders   = useStockInsiders(upperTicker);
  const analysts   = useStockAnalysts(upperTicker);
  const news       = useStockNews(upperTicker);
  const options    = useStockOptions(upperTicker);
  const financials = useStockFinancials(upperTicker);

  return (
    <div className="min-h-screen bg-slate-950">
      <NavBar crumbs={[{ label: 'Dashboard', to: '/' }, { label: upperTicker }]} />

      <main className="mx-auto max-w-screen-2xl px-4 lg:px-6">
        {/* ── Page-level tab bar ── */}
        <div className="border-b border-slate-800 flex gap-1 pt-4">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={[
                'px-4 py-2 text-sm font-medium rounded-t transition-colors -mb-px',
                activeTab === t.id
                  ? 'border border-b-slate-900 border-slate-700 bg-slate-900 text-blue-400'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent',
              ].join(' ')}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Stock header (always visible) ── */}
        <div className="py-4">
          <StockHeader
            data={summary.data}
            isLoading={summary.isLoading}
            isError={summary.isError}
          />
        </div>

        {/* ── Tab content ── */}
        <div className="pb-8">
          {/* OVERVIEW: Price chart + Technicals + Options */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-3">
                <PriceChart ticker={upperTicker} />
              </div>
              <div className="lg:col-span-1">
                <TechnicalPanel
                  data={technicals.data}
                  isLoading={technicals.isLoading}
                  isError={technicals.isError}
                />
              </div>
              <div className="lg:col-span-2">
                <OptionsPanel
                  data={options.data}
                  isLoading={options.isLoading}
                  isError={options.isError}
                />
              </div>
            </div>
          )}

          {/* RESEARCH: Earnings + Insiders + Analysts */}
          {activeTab === 'research' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <EarningsTable
                data={earnings.data}
                isLoading={earnings.isLoading}
                isError={earnings.isError}
              />
              <InsiderFeed
                data={insiders.data}
                isLoading={insiders.isLoading}
                isError={insiders.isError}
              />
              <AnalystPanel
                data={analysts.data}
                isLoading={analysts.isLoading}
                isError={analysts.isError}
              />
            </div>
          )}

          {/* NEWS */}
          {activeTab === 'news' && (
            <NewsFeed
              data={news.data}
              isLoading={news.isLoading}
              isError={news.isError}
            />
          )}

          {/* FINANCIALS */}
          {activeTab === 'financials' && (
            <FinancialStatements
              data={financials.data}
              isLoading={financials.isLoading}
              isError={financials.isError}
            />
          )}
        </div>
      </main>
    </div>
  );
}
