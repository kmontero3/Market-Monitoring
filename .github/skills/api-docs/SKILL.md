---
name: api-docs
description: "Use when writing or improving documentation for this codebase. Covers FastAPI OpenAPI docstrings with response_model and error codes, TSDoc comments for TypeScript hooks and interfaces, README section templates, and inline comment conventions for financial logic. Triggers: docstring, documentation, comment, JSDoc, TSDoc, OpenAPI, swagger, README, describe, explain."
---

# API Docs Skill

## When to Use
- Adding docstrings to FastAPI route handlers
- Documenting TypeScript hooks or interfaces with TSDoc
- Writing or updating README sections
- Adding inline comments to financial calculation logic in services

---

## FastAPI Route Docstring Format

Every route handler should have a docstring with: a one-line summary (first line), optional description, and explicit `responses={}` on the decorator for non-200 codes.

```python
@router.get(
    "/stocks/{ticker}/summary",
    response_model=StockSummaryResponse,
    responses={
        400: {"description": "Invalid ticker symbol"},
        404: {"description": "Ticker not found or delisted"},
        500: {"description": "Data provider error"},
    },
)
def stock_summary(ticker: str):
    """Return the latest price summary for a stock ticker.

    Fetches current price, absolute and percentage change from previous close,
    52-week high/low, current volume, and 20-day average volume from yfinance.
    Results are cached for 5 minutes.
    """
    ...
```

**Required on every route:**
- `response_model=` — already on most routes; add where missing
- `responses={}` — document at minimum 400 (for ticker routes), 404, 500
- Docstring: one-line summary + what data source, cache duration

---

## TSDoc for Hooks

```ts
/**
 * Fetches the latest stock price summary for a given ticker.
 *
 * Backed by `/api/stocks/{ticker}/summary`. Refetches every 5 minutes.
 *
 * @param ticker - Uppercase ticker symbol (e.g. "AAPL", "MSFT")
 * @returns TanStack Query result containing {@link StockSummary}
 */
export function useStockSummary(ticker: string) { ... }
```

---

## TSDoc for Interfaces (types/index.ts)

Document every field that isn't self-explanatory:

```ts
export interface Technicals {
  price: number;
  /** 14-period Relative Strength Index. Overbought >70, oversold <30. */
  rsi_14: number;
  sma_20: number | null;
  sma_50: number | null;
  sma_200: number | null;
  /** 12-period Exponential Moving Average. Used to compute MACD (ema_12 - ema_26). */
  ema_12: number | null;
  ema_26: number | null;
  /** 14-period Average True Range — measures volatility, not direction. */
  atr_14: number;
  bb_upper: number | null;
  bb_lower: number | null;
  /** Bollinger Band middle line = 20-period SMA. */
  bb_middle: number | null;
  volume_20d_avg: number;
  current_volume: number;
}
```

---

## Inline Comments for Financial Logic

Add inline comments when the financial meaning isn't obvious from the code:

```python
# YoY PCE — divide current month value by same month 1 year ago
pce_yoy = pce.pct_change(12) * 100

# T10Y2Y spread — negative means yield curve is inverted (recession signal)
is_inverted = latest_val < 0

# lookback = min(requested days, available data) to avoid IndexError on new listings
idx = min(lookback, len(series) - 1)
```

---

## README Sections

Maintain these sections in `README.md`:

```markdown
## Quick Start
## Environment Variables   ← table with all .env keys, required/optional, default
## API Reference           ← link to http://localhost:8000/docs (FastAPI Swagger)
## Architecture            ← 3-layer diagram: frontend (React/Vite) → backend (FastAPI) → data (yfinance/FRED/Finnhub)
## Development             ← exact run commands for backend and frontend
## Testing                 ← how to run pytest, vitest, playwright, locust
```

---

## What NOT to Document
- Conventional boilerplate (standard FastAPI patterns, obvious variable names)
- Re-documenting what types already express (e.g., don't comment `price: number; // a number`)
- Private/internal helper functions unless the logic is financially non-obvious
