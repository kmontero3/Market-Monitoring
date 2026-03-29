---
name: fastapi-endpoint
description: "Use when adding, editing, or reviewing FastAPI routes, services, or cache logic in this codebase. Covers the router→service→cache layering pattern, TTL tier selection, ticker validation, pydantic response models, error handling conventions, and FRED/yfinance/Finnhub service patterns. Triggers: endpoint, router, FastAPI, route, pydantic, CORS, cache, TTL, Python backend, service function, API."
---

# FastAPI Endpoint Skill

## When to Use
- Adding a new API endpoint to any router
- Adding a new service function to `yfinance_service.py`, `fred_service.py`, or `finnhub_service.py`
- Adjusting cache TTL assignments in `cache.py`
- Changing the FastAPI app configuration in `main.py`

## Mandatory Layering Pattern
Every new endpoint MUST follow this exact three-layer pattern. No business logic in routes:

```
Route handler (routers/*.py)
  → Check cache (cache.py TTLCache)
  → Call service function (services/*.py)
  → Store result in cache
  → Return result
```

### Route handler template
```python
@router.get("/stocks/{ticker}/my-endpoint", response_model=MyResponseModel)
def my_endpoint(ticker: str):
    ticker = _validate_ticker(ticker)          # ALWAYS first for ticker routes
    key = f"my-key:{ticker}"
    if key in STOCK_CACHE:
        return STOCK_CACHE[key]
    try:
        result = get_my_data(ticker)           # service function
        STOCK_CACHE[key] = result
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

## Cache Tier Selection
Choose the correct cache from `cache.py` based on data update frequency:

| Cache | TTL | Import | Use for |
|---|---|---|---|
| `MARKET_CACHE` | 5 min | `from app.cache import MARKET_CACHE` | S&P 500 price, VIX, sector ETF prices |
| `STOCK_CACHE` | 5 min | `from app.cache import STOCK_CACHE` | Stock summary, OHLCV, technicals, options |
| `ECONOMIC_CACHE` | 1 hr | `from app.cache import ECONOMIC_CACHE` | Treasury yields (DGS2, DGS10, T10Y2Y) |
| `PCE_CACHE` | 6 hr | `from app.cache import PCE_CACHE` | PCE inflation (PCEPILFE — monthly) |
| `FUNDAMENTAL_CACHE` | 4 hr | `from app.cache import FUNDAMENTAL_CACHE` | Earnings, insiders, analyst ratings |
| `NEWS_CACHE` | 30 min | `from app.cache import NEWS_CACHE` | Company news |

**Never create a new TTLCache in a router or service file.** All caches are defined in `cache.py` only.

## Ticker Validation
All ticker-based routes MUST call `_validate_ticker()` before anything else.  
The validator is defined in `routers/stocks.py` — do not re-define it:

```python
# Validated regex: ^[A-Za-z0-9\^\.\-]{1,20}$
ticker = _validate_ticker(ticker)
```

This returns the ticker uppercased and strips whitespace. Raises `HTTPException(400)` on invalid input.

## Router Placement
| New endpoint type | Router file | Prefix |
|---|---|---|
| Market-wide data (indices, sectors) | `routers/market.py` | `/api/market` |
| Economic indicators (FRED data) | `routers/economic.py` | `/api/economic` |
| Per-stock data | `routers/stocks.py` | `/api` → `/api/stocks/{ticker}/...` |

**Do not modify `main.py`** — router mounts are already correct.

## Service Function Rules
- Service functions are pure data functions — no HTTP concerns, no caching, no FastAPI imports.
- Return plain `dict` or `list[dict]` — not Pydantic models.
- Use `.get(key, default)` on all `yf.Ticker().info` accesses — keys are unstable across yfinance versions.
- Always call `.tz_localize(None)` on timezone-aware Pandas DatetimeIndex before iterating.
- Always call `.dropna()` on FRED series before using — FRED series contain NaN observation gaps.

## Error Handling Convention
```python
# ValueError = data not found → 404
except ValueError as e:
    raise HTTPException(status_code=404, detail=str(e))

# Everything else → 500
except Exception as e:
    raise HTTPException(status_code=500, detail=str(e))
```

## Period / Interval Validation Pattern
For endpoints accepting `period` or `interval` query params, use the exact regex patterns already established:

```python
_VALID_PERIOD = "^(1d|5d|1mo|3mo|6mo|1y|2y|5y|max)$"
_VALID_INTERVAL = "^(1m|5m|15m|30m|60m|1d|1wk|1mo)$"

@router.get("/my-endpoint")
def my_endpoint(period: str = Query("3mo", pattern=_VALID_PERIOD)):
    ...
```

## Adding a New Cache Entry
If a new data type doesn't fit existing TTL tiers, add a new TTLCache to `cache.py` only:

```python
# cache.py — add new cache here
MY_NEW_CACHE: TTLCache = TTLCache(maxsize=100, ttl=<seconds>)
```

Then import it where needed in the router.
