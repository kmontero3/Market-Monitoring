# Market Monitor

Personal market monitoring dashboard built with React + FastAPI.

## Quick Start

### 1. Set API Keys
Copy `.env.example` → `.env` and fill in your keys:
- **FRED API key**: [fred.stlouisfed.org/docs/api/api_key.html](https://fred.stlouisfed.org/docs/api/api_key.html) (free, instant)
- **Finnhub API key**: [finnhub.io](https://finnhub.io) (free tier, no credit card)

```
FRED_API_KEY=your_key
FINNHUB_API_KEY=your_key
```

### 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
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

## Features

### Dashboard (`/`)
- S&P 500 daily price & % change
- VIX level & daily change (color-coded: green < 20, amber 20–30, red > 30)
- Sector performance table — 11 SPDR sector ETFs ranked by return (1D/1W/1M/3M toggle), clickable to open stock detail
- Treasury yields chart — 2Y & 10Y toggleable lines, multiple timeframes (default 3M)
- Yield curve spread (10Y–2Y) with inversion indicator
- Core PCE (YoY) card with 2-year trend chart
- Search bar — navigate to any stock/ETF detail page

### Stock Detail (`/stock/:ticker`)
- Price header: current price, daily change, 52W high/low, volume
- Price chart — candlestick or line (toggle), 1M–2Y timeframe, volume histogram overlay
- Technical panel: RSI(14) gauge, SMA 20/50/200 + EMA 12/26 with above/below signal, ATR(14), Bollinger Bands, volume vs 20D avg
- Earnings surprises table (8 quarters, Finnhub)
- Insider transactions feed — buy/sell (Finnhub)
- Analyst ratings — price target range, rating distribution bar, 6-month history chart (Finnhub)
- News feed — last 30 days (Finnhub)
- Options panel — put/call ratio (volume + OI), ATM IV per expiration, call vs put volume bar chart (yfinance)

## Data Sources
| Data | Source |
|---|---|
| Prices, VIX, ETFs, technicals, options | yfinance (no key needed) |
| 2Y/10Y treasury yields, PCE | FRED API (free key) |
| Earnings, insiders, analysts, news | Finnhub (free key) |

## Architecture
```
frontend/   React 18 + Vite + TypeScript + Tailwind CSS
            TanStack Query (caching/polling) · React Router v6
            TradingView Lightweight Charts · Recharts · Lucide icons

backend/    FastAPI + Python 3.13
            yfinance · fredapi · finnhub-python
            cachetools TTLCache (5 min market, 1hr yields, 6hr PCE, 4hr fundamentals)
```

## Deployment (optional)
- **Frontend**: [Vercel](https://vercel.com) — connect GitHub repo, set `VITE_API_BASE_URL` to your Render URL
- **Backend**: [Render](https://render.com) — Python web service, set `FRED_API_KEY` + `FINNHUB_API_KEY` + `ALLOWED_ORIGINS` env vars

## Future: Schwab Integration
The backend is structured to accept a `/auth/schwab/*` router when you're ready. Render provides a persistent HTTPS URL suitable for OAuth redirect callbacks.
