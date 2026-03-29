import axios from 'axios';
import type {
  AnalystData,
  EarningsSurprise,
  FinancialStatements,
  InsiderTransaction,
  MarketOverview,
  NewsItem,
  OHLCVBar,
  OptionsData,
  PCEData,
  SearchResult,
  SectorPerformance,
  StockSummary,
  Technicals,
  TickerBarData,
  YieldsData,
  YieldSpreadData,
} from '../types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  timeout: 30000,
});

// ── Market ────────────────────────────────────────────────────────────────────
export const marketApi = {
  getOverview: (): Promise<MarketOverview> =>
    api.get('/api/market/overview').then((r) => r.data),

  getSectors: (timeframe = '1d'): Promise<SectorPerformance[]> =>
    api.get('/api/market/sectors', { params: { timeframe } }).then((r) => r.data),

  getTickerBar: (): Promise<TickerBarData> =>
    api.get('/api/market/ticker-bar').then((r) => r.data),
};

// ── Economic ──────────────────────────────────────────────────────────────────
export const economicApi = {
  getYields: (period = '3mo'): Promise<YieldsData> =>
    api.get('/api/economic/yields', { params: { period } }).then((r) => r.data),

  getYieldSpread: (period = '3mo'): Promise<YieldSpreadData> =>
    api.get('/api/economic/yield-spread', { params: { period } }).then((r) => r.data),

  getPCE: (): Promise<PCEData> =>
    api.get('/api/economic/pce').then((r) => r.data),
};

// ── Stocks ────────────────────────────────────────────────────────────────────
export const stockApi = {
  getSummary: (ticker: string): Promise<StockSummary> =>
    api.get(`/api/stocks/${ticker}/summary`).then((r) => r.data),

  getOHLCV: (
    ticker: string,
    period = '3mo',
    interval = '1d',
  ): Promise<OHLCVBar[]> =>
    api
      .get(`/api/stocks/${ticker}/ohlcv`, { params: { period, interval } })
      .then((r) => r.data),

  getTechnicals: (ticker: string): Promise<Technicals> =>
    api.get(`/api/stocks/${ticker}/technicals`).then((r) => r.data),

  getEarnings: (ticker: string): Promise<EarningsSurprise[]> =>
    api.get(`/api/stocks/${ticker}/earnings`).then((r) => r.data),

  getInsiders: (ticker: string): Promise<InsiderTransaction[]> =>
    api.get(`/api/stocks/${ticker}/insiders`).then((r) => r.data),

  getAnalysts: (ticker: string): Promise<AnalystData> =>
    api.get(`/api/stocks/${ticker}/analysts`).then((r) => r.data),

  getNews: (ticker: string): Promise<NewsItem[]> =>
    api.get(`/api/stocks/${ticker}/news`).then((r) => r.data),

  getOptions: (ticker: string): Promise<OptionsData> =>
    api.get(`/api/stocks/${ticker}/options`).then((r) => r.data),

  getFinancials: (ticker: string): Promise<FinancialStatements> =>
    api.get(`/api/stocks/${ticker}/financials`).then((r) => r.data),

  search: (q: string): Promise<SearchResult[]> =>
    api.get('/api/search', { params: { q } }).then((r) => r.data),
};
