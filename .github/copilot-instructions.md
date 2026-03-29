# Market Monitor — Workspace Instructions

## Stack
| Layer | Technology |
|---|---|
| Backend | Python 3.12, FastAPI, uvicorn, pydantic-settings |
| Data | yfinance, fredapi (FRED), finnhub-python |
| Cache | cachetools TTLCache |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS v3 |
| State | TanStack Query v5 (`@tanstack/react-query`) |
| Charts | Recharts (dashboard), lightweight-charts (stock OHLCV) |
| HTTP | axios |
| Routing | react-router-dom v6 |

## Project Structure
```
backend/app/
  main.py          — FastAPI app, CORS (GET-only), router mounts
  config.py        — Settings via pydantic-settings (FRED_API_KEY, FINNHUB_API_KEY, ALLOWED_ORIGINS)
  cache.py         — All TTLCache instances (single source of truth for TTLs)
  routers/
    market.py      — /api/market/overview, /api/market/sectors
    economic.py    — /api/economic/yields, /yield-spread, /pce
    stocks.py      — /api/stocks/{ticker}/*, /api/search
  services/
    yfinance_service.py  — price data, OHLCV, 9 technical indicators, options IV
    fred_service.py      — Treasury yields (DGS2, DGS10, T10Y2Y), PCE (PCEPILFE)
    finnhub_service.py   — earnings surprises, insider transactions, analyst ratings, news

frontend/src/
  types/index.ts   — all shared TypeScript interfaces (source of truth for data shapes)
  services/api.ts  — axios instance + marketApi, economicApi, stockApi
  hooks/
    useMarket.ts   — useMarketOverview, useSectors, useYields, useYieldSpread, usePCE
    useStock.ts    — useStockSummary, useStockOHLCV, useStockTechnicals, useStockEarnings,
                     useStockInsiders, useStockAnalysts, useStockNews, useStockOptions
  pages/
    DashboardPage.tsx  — market summary bar, sector table, yield charts, PCE card
    StockPage.tsx      — stock header, price chart, technicals, earnings, insiders, analysts, news, options
  components/
    dashboard/     — MarketSummaryBar, SectorTable, YieldChart, YieldSpreadChart, PCECard
    stock/         — StockHeader, PriceChart, TechnicalPanel, EarningsTable, InsiderFeed,
                     AnalystPanel, NewsFeed, OptionsPanel
    shared/        — KPICard, LoadingSpinner, SearchBar, TimeframeToggle
```

## Cache TTL Tiers (backend/app/cache.py)
| Cache | TTL | Use for |
|---|---|---|
| MARKET_CACHE | 5 min | prices, sectors, technicals, options |
| ECONOMIC_CACHE | 1 hr | Treasury yields (DGS2, DGS10, T10Y2Y) |
| PCE_CACHE | 6 hr | PCE (PCEPILFE — monthly release) |
| STOCK_CACHE | 5 min | summary, OHLCV, technicals, options |
| FUNDAMENTAL_CACHE | 4 hr | earnings, insiders, analysts |
| NEWS_CACHE | 30 min | company news |

## Frontend TanStack Query staleTime Convention
Match client staleTime slightly under backend TTL so data stays fresh without thrashing:
- Market/sectors/stock price/technicals: `staleTime: 4 * 60 * 1000` (4 min), `refetchInterval: 5 * 60 * 1000`
- Yields: `staleTime: 55 * 60 * 1000`, `refetchInterval: 60 * 60 * 1000`
- PCE: `staleTime: 5 * 60 * 60 * 1000` (no refetchInterval — monthly data)
- Earnings/insiders/analysts: `staleTime: 4 * 60 * 60 * 1000` (no refetchInterval)
- News: `staleTime: 30 * 60 * 1000`, `refetchInterval: 30 * 60 * 1000`

## Backend Conventions
- **Layering**: route handler → cache lookup → service function → return. No business logic in routes.
- **Ticker validation**: Always run `_validate_ticker()` from `routers/stocks.py` before using ticker in cache keys or service calls. Regex: `^[A-Za-z0-9\^\.\-]{1,20}$`
- **Error handling**: `ValueError` → 404, all other exceptions → 500 with `str(e)`.
- **API is GET-only** — no POST/PUT/DELETE endpoints.
- **yfinance quirks**: Use `.get()` with defaults on `.info` dict keys (unstable across versions). Always `.tz_localize(None)` on timezone-aware DatetimeIndex before converting to dict.
- **FRED quirks**: Series can contain NaN gaps — always `.dropna()` before using.
- **Finnhub rate limit**: 60 calls/min on free tier. `earnings_surprises` returns last 4-8 quarters; `recommendation_trends` returns 4-month history.

## Frontend Conventions
- **Charts**: Use `Recharts` (`<AreaChart>`, `<LineChart>`) for dashboard time-series. Use `lightweight-charts` (`createChart`) for stock OHLCV candlestick/area charts.
- **Components**: Always guard loading/error states at top of component body before rendering data. Use `<LoadingSpinner />` for loading, inline error text for errors.
- **Shared components**: Prefer `KPICard` for single-value metrics, `TimeframeToggle` for period selectors, `SearchBar` for debounced search.
- **No `useEffect` + `useState` for data fetching** — all server data goes through TanStack Query hooks.
- **Types**: All interfaces live in `frontend/src/types/index.ts`. Never inline type definitions in component files.

## Environment Variables
| Variable | Required | Default |
|---|---|---|
| `FRED_API_KEY` | Yes | "" |
| `FINNHUB_API_KEY` | Yes | "" |
| `ALLOWED_ORIGINS` | No | `http://localhost:5173,http://localhost:3000` |
| `VITE_API_BASE_URL` | No | `http://localhost:8000` |

## Dev Commands
```bash
# Backend
cd backend && uvicorn app.main:app --reload

# Frontend
cd frontend && npm run dev

# Build frontend
cd frontend && npm run build
```

## Inter-Agent Handoff Contract
When one agent produces a spec for another agent to implement, format it as:

```
## HANDOFF SPEC
From: <agent-name>
To: <agent-name>
Task: <one line summary>
Inputs: <what data/parameters are needed>
Outputs: <expected shape / interface / endpoint>
Constraints: <any must-follow rules>
```

<skills>
<skill>
<name>equity-research</name>
<description>Use when interpreting or displaying earnings surprises, analyst ratings, insider transactions, or building equity research summary views. Covers EarningsTable, AnalystPanel, InsiderFeed component logic, earnings quality scoring, consensus tracking, and sentiment signals. Triggers: earnings, analyst, insider, consensus, surprise, EPS, rating, recommendation, buy, sell, hold.</description>
<file>.github/skills/equity-research/SKILL.md</file>
</skill>
<skill>
<name>financial-modeling</name>
<description>Use when building new financial metric endpoints, computing valuation ratios, designing DCF models, or interpreting financial statement data. Covers P/E, EV/EBITDA, DCF, PEG ratio implementation, earnings quality scoring, and financial ratio table design. Triggers: valuation, DCF, P/E, EV/EBITDA, PEG, financial model, ratio, intrinsic value, multiples.</description>
<file>.github/skills/financial-modeling/SKILL.md</file>
</skill>
<skill>
<name>financial-data-analysis</name>
<description>Use when processing financial time series — yfinance OHLCV, FRED economic series, pandas DataFrames, or numpy arrays. Covers rolling window calculations, indicator math, NaN gap handling, timezone issues, MultiIndex DataFrames, and series transformations. Triggers: OHLCV, time series, pandas, numpy, rolling, indicator, NaN, timezone, MultiIndex, returns, correlation, volatility.</description>
<file>.github/skills/financial-data-analysis/SKILL.md</file>
</skill>
<skill>
<name>github-pr-review</name>
<description>Use when preparing code for GitHub — auditing files before a push, generating PR/commit descriptions, checking .gitignore completeness, validating .env.example against config.py, auditing requirements.txt for unused deps, and reviewing diffs. Triggers: push, PR, pull request, commit, git, release, review, changelog, audit, cleanup, gitignore, requirements, env example.</description>
<file>.github/skills/github-pr-review/SKILL.md</file>
</skill>
</skills>
