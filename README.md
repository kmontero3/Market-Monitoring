# Market Monitor

Personal market monitoring dashboard — React + FastAPI + SEC EDGAR + FRED + Finnhub.

## Quick Start

### 1. Set API Keys
Copy `backend/.env.example` → `backend/.env` and fill in your keys:
- **FRED API key**: [fred.stlouisfed.org/docs/api/api_key.html](https://fred.stlouisfed.org/docs/api/api_key.html) (free, instant)
- **Finnhub API key**: [finnhub.io](https://finnhub.io) (free tier, no credit card)

```
FRED_API_KEY=your_fred_api_key_here
FINNHUB_API_KEY=your_finnhub_api_key_here
```

### 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
uvicorn app.main:app --reload
# → http://localhost:8000
# → http://localhost:8000/docs  (Swagger UI)
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

---

## Features

### Dashboard (`/`)

**Animated Ticker Bar**  
A continuous 3-group carousel at the top of the dashboard:
- **Indices** — S&P 500, NASDAQ, Dow Jones, Russell 2000, VIX (static display, 12s hold)
- **Rates** — 2Y, 5Y, 10Y, 30Y Treasury yields with daily bps change (static display, 12s hold)
- **Sectors** — all 11 SPDR sector ETFs scrolling right-to-left (pauses when last sector is visible)  
Each group slides up to the next with a smooth vertical transition. All groups sorted by largest gainers first.

**Sector Performance Table**  
11 SPDR sector ETFs ranked by return (1D / 1W / 1M / 3M toggle). Click any row to open stock detail.

**Treasury Yields Chart**  
2Y & 10Y yield lines, multiple timeframes (1MO–2Y, default 3MO).

**Yield Curve Spread (10Y–2Y)**  
Spread chart with inversion indicator.

**Core PCE (YoY)**  
Latest Core PCE reading with 2-year trend chart and Fed 2% target line.

**Search Bar**  
Debounced ticker/company search — navigate directly to any stock or ETF detail page.

---

### Stock Detail (`/stock/:ticker`)

Persistent **NavBar** with breadcrumb navigation (Dashboard → Ticker) and search. Four top-level tabs keep each view focused:

#### Overview Tab
- **Price Chart** — candlestick or line toggle, 1M–2Y timeframe, volume histogram overlay (TradingView Lightweight Charts)
- **Technical Panel** — RSI(14) gauge with overbought/oversold zones, SMA 20/50/200 + EMA 12/26 with above/below signal, Bollinger Bands (20, 2σ), ATR(14), volume vs 20D average
- **Options Panel** — put/call ratio (volume + OI), ATM IV per expiration, call vs put volume bar chart

#### Research Tab
- **Earnings Surprises** — last 8 quarters with estimate, actual, and % surprise (Finnhub)
- **Insider Transactions** — buy/sell feed with shares and price (Finnhub), scrollable
- **Analyst Ratings** — price target range (low/mean/high), rating distribution bar, 6-month recommendation trend chart (Finnhub)

#### News Tab
- Latest company news (up to 30 days, Finnhub)

#### Financials Tab
- **3-Statement Model** from SEC EDGAR XBRL — 4 most-recent fiscal years  
  - **Income Statement**: Revenue, Gross Profit, Operating Income, EBITDA, Net Income, EPS (basic/diluted), shares outstanding  
  - **Balance Sheet**: Total Assets, Current Assets, Cash, Total Liabilities, Current Liabilities, Long-Term Debt, Total Equity  
  - **Cash Flow Statement**: Operating CF, CapEx, Free Cash Flow, Financing CF  
- Equity-only: ETFs and non-equity instruments return a graceful unavailable message

---

## Data Sources

| Data | Source | Notes |
|---|---|---|
| Index prices (SPX, NDX, DJI, RUT, VIX) | yfinance | No API key required |
| Sector ETF prices & returns | yfinance | 11 SPDR ETFs |
| Stock prices, OHLCV, technicals, options | yfinance | No API key required |
| 2Y / 5Y / 10Y / 30Y Treasury yields | FRED API | Free key required |
| Core PCE inflation | FRED API | Monthly series |
| Earnings surprises | Finnhub | Free key, 60 req/min |
| Insider transactions | Finnhub | Free key |
| Analyst ratings / recommendations | Finnhub | Free key |
| Company news | Finnhub | Free key |
| 3-Statement financial model | SEC EDGAR XBRL | No key required |

---

## Architecture

```
frontend/   React 18 + Vite + TypeScript + Tailwind CSS v3
            TanStack Query v5 (caching / polling)
            React Router v6  ·  Lucide React icons
            TradingView Lightweight Charts (OHLCV candlestick)
            Recharts (dashboard time-series, options, analyst bar charts)

backend/    FastAPI + Python 3.12
            yfinance  ·  fredapi  ·  finnhub-python  ·  requests (SEC EDGAR)
            cachetools TTLCache:
              MARKET_CACHE    5 min  — index/sector/options prices
              STOCK_CACHE     5 min  — summary, OHLCV, technicals
              ECONOMIC_CACHE  1 hr   — Treasury yield series
              PCE_CACHE       6 hr   — Core PCE series
              FUNDAMENTAL_CACHE 4 hr — earnings, insiders, analysts
              NEWS_CACHE      30 min — company news
              EDGAR_CACHE     12 hr  — 3-statement model (SEC EDGAR XBRL)
```

### Backend Endpoints

| Endpoint | Description |
|---|---|
| `GET /api/market/overview` | S&P 500 + VIX daily snapshot |
| `GET /api/market/sectors` | 11 sector ETFs with return for timeframe |
| `GET /api/market/ticker-bar` | All indices, rates, sectors sorted by gainers |
| `GET /api/economic/yields` | 2Y & 10Y Treasury yield series |
| `GET /api/economic/yield-spread` | 10Y–2Y spread series |
| `GET /api/economic/pce` | Core PCE YoY series |
| `GET /api/stocks/{ticker}/summary` | Price, change, 52W range, volume |
| `GET /api/stocks/{ticker}/ohlcv` | OHLCV bars with volume |
| `GET /api/stocks/{ticker}/technicals` | RSI, MAs, ATR, Bollinger Bands |
| `GET /api/stocks/{ticker}/earnings` | Earnings surprise history |
| `GET /api/stocks/{ticker}/insiders` | Insider transaction feed |
| `GET /api/stocks/{ticker}/analysts` | Analyst ratings & price targets |
| `GET /api/stocks/{ticker}/news` | Recent company news |
| `GET /api/stocks/{ticker}/options` | Options chain summary, PCR, IV |
| `GET /api/stocks/{ticker}/financials` | 3-statement model from SEC EDGAR |
| `GET /api/search` | Ticker / company name search |

---

## Development

```bash
# Run tests (backend)
cd backend
pytest

# Run tests (frontend)
cd frontend
npm run test

# Run E2E tests
cd frontend
npm run test:e2e

# Build frontend for production
cd frontend
npm run build
```

## Deployment (optional)
- **Frontend**: [Vercel](https://vercel.com) — connect GitHub repo, set `VITE_API_BASE_URL` to your backend URL
- **Backend**: [Render](https://render.com) — Python web service, set `FRED_API_KEY` + `FINNHUB_API_KEY` + `ALLOWED_ORIGINS`
