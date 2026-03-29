// ── Market Overview ──────────────────────────────────────────────────────────
export interface MarketOverview {
  sp500: {
    price: number;
    change_abs: number;
    change_pct: number;
  };
  vix: {
    level: number;
    change: number;
  };
}

// ── Sectors ──────────────────────────────────────────────────────────────────
export interface SectorPerformance {
  ticker: string;
  name: string;
  price: number;
  change_pct: number;
  rank: number;
}

// ── Economic ─────────────────────────────────────────────────────────────────
export interface YieldPoint {
  date: string;
  value: number;
}

export interface YieldsData {
  two_year: YieldPoint[];
  ten_year: YieldPoint[];
  latest: {
    two_year: number | null;
    ten_year: number | null;
  };
}

export interface YieldSpreadData {
  spread: YieldPoint[];
  latest: number;
  is_inverted: boolean;
}

export interface PCEData {
  latest_yoy: number | null;
  latest_date: string | null;
  history: YieldPoint[];
}

// ── Stock ─────────────────────────────────────────────────────────────────────
export interface StockSummary {
  ticker: string;
  name: string;
  price: number;
  change_abs: number;
  change_pct: number;
  high_52w: number;
  low_52w: number;
  volume: number;
  avg_volume_20d: number;
}

export interface OHLCVBar {
  time: string; // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Technicals {
  price: number;
  rsi_14: number;
  sma_20: number | null;
  sma_50: number | null;
  sma_200: number | null;
  ema_12: number | null;
  ema_26: number | null;
  atr_14: number;
  bb_upper: number | null;
  bb_lower: number | null;
  bb_middle: number | null;
  volume_20d_avg: number;
  current_volume: number;
}

export interface EarningsSurprise {
  period: string;
  actual: number | null;
  estimate: number | null;
  surprise: number | null;
  surprise_percent: number | null;
}

export interface InsiderTransaction {
  name: string;
  shares: number;
  price_per_share: number;
  transaction_date: string;
  transaction_code: string;
  is_buy: boolean;
}

export interface RecommendationTrend {
  period: string;
  strong_buy: number;
  buy: number;
  hold: number;
  sell: number;
  strong_sell: number;
}

export interface AnalystData {
  trends: RecommendationTrend[];
  price_target: {
    mean: number | null;
    high: number | null;
    low: number | null;
    median: number | null;
  } | null;
}

export interface NewsItem {
  headline: string;
  source: string;
  url: string;
  datetime: number;
  summary: string;
  image: string;
}

export interface ExpirationOptions {
  expiration: string;
  call_volume: number;
  put_volume: number;
  call_open_interest: number;
  put_open_interest: number;
  atm_iv_pct: number | null;
}

export interface OptionsData {
  put_call_ratio_volume: number | null;
  put_call_ratio_oi: number | null;
  total_call_volume: number;
  total_put_volume: number;
  total_call_oi: number;
  total_put_oi: number;
  expirations: ExpirationOptions[];
}

export interface SearchResult {
  ticker: string;
  name: string;
  type: string;
  exchange: string;
}

// ── 3-Statement Model ─────────────────────────────────────────────────────────
export type FinancialPeriodData = { [period: string]: number | null };

export interface IncomeStatement {
  revenue: FinancialPeriodData;
  cost_of_revenue: FinancialPeriodData;
  gross_profit: FinancialPeriodData;
  research_and_development: FinancialPeriodData;
  selling_general_admin: FinancialPeriodData;
  operating_income: FinancialPeriodData;
  ebitda: FinancialPeriodData;
  interest_expense: FinancialPeriodData;
  pretax_income: FinancialPeriodData;
  income_tax: FinancialPeriodData;
  net_income: FinancialPeriodData;
  eps_basic: FinancialPeriodData;
  eps_diluted: FinancialPeriodData;
  shares_basic: FinancialPeriodData;
  shares_diluted: FinancialPeriodData;
}

export interface BalanceSheet {
  cash_and_equivalents: FinancialPeriodData;
  accounts_receivable: FinancialPeriodData;
  inventory: FinancialPeriodData;
  current_assets: FinancialPeriodData;
  property_plant_equipment: FinancialPeriodData;
  goodwill: FinancialPeriodData;
  total_assets: FinancialPeriodData;
  accounts_payable: FinancialPeriodData;
  current_liabilities: FinancialPeriodData;
  long_term_debt: FinancialPeriodData;
  total_liabilities: FinancialPeriodData;
  retained_earnings: FinancialPeriodData;
  shareholders_equity: FinancialPeriodData;
}

export interface CashFlowStatement {
  operating_cash_flow: FinancialPeriodData;
  depreciation_amortization: FinancialPeriodData;
  stock_based_compensation: FinancialPeriodData;
  capital_expenditures: FinancialPeriodData;
  free_cash_flow: FinancialPeriodData;
  investing_cash_flow: FinancialPeriodData;
  financing_cash_flow: FinancialPeriodData;
  net_change_in_cash: FinancialPeriodData;
}

export interface FinancialStatements {
  ticker: string;
  entity_name: string;
  period_type: 'annual';
  periods: string[];
  income_statement: IncomeStatement;
  balance_sheet: BalanceSheet;
  cash_flow_statement: CashFlowStatement;
  metadata: {
    currency: string;
    fiscal_year_end: string;
    market_cap: number | null;
    cik: string;
  };
}

// ── Ticker Bar ────────────────────────────────────────────────────────────────
export interface TickerBarIndex {
  label: string;
  value: number;
  change_abs: number;
  change_pct: number;
}

export interface TickerBarRate {
  label: string;
  value: number;
  change_bps: number;
  change_pct: number;
}

export interface TickerBarSector {
  label: string;
  ticker: string;
  value: number;
  change_pct: number;
}

export interface TickerBarData {
  indices: TickerBarIndex[];
  rates: TickerBarRate[];
  sectors: TickerBarSector[];
}
