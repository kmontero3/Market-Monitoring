# Cache Tier Reference

All caches are defined in `backend/app/cache.py`. Import the correct one in your router.

| Cache name | TTL | maxsize | Use for | Import |
|---|---|---|---|---|
| `MARKET_CACHE` | 300s (5 min) | 20 | S&P 500, VIX, sector ETF performance | `from app.cache import MARKET_CACHE` |
| `STOCK_CACHE` | 300s (5 min) | 500 | Stock summary, OHLCV, technicals, options IV | `from app.cache import STOCK_CACHE` |
| `ECONOMIC_CACHE` | 3600s (1 hr) | 20 | Treasury yields: DGS2, DGS10, T10Y2Y | `from app.cache import ECONOMIC_CACHE` |
| `PCE_CACHE` | 21600s (6 hr) | 5 | PCE inflation index (PCEPILFE — monthly FRED release) | `from app.cache import PCE_CACHE` |
| `FUNDAMENTAL_CACHE` | 14400s (4 hr) | 500 | Earnings surprises, insider transactions, analyst ratings | `from app.cache import FUNDAMENTAL_CACHE` |
| `NEWS_CACHE` | 1800s (30 min) | 500 | Company news from Finnhub | `from app.cache import NEWS_CACHE` |

## Cache Key Conventions
Cache keys follow the pattern `"<data-type>:<ticker>"` or `"<data-type>:<ticker>:<param1>:<param2>"`:

```python
key = f"summary:{ticker}"
key = f"ohlcv:{ticker}:{period}:{interval}"
key = f"technicals:{ticker}"
key = f"earnings:{ticker}"
key = f"insiders:{ticker}"
key = f"analysts:{ticker}"
key = f"news:{ticker}"
key = f"options:{ticker}"
key = f"yields:{period}"
key = f"spread:{period}"
key = "pce"
key = f"overview"
key = f"sectors:{timeframe}"
```

## Frontend staleTime Alignment
The frontend TanStack Query `staleTime` must be set slightly **under** the backend TTL to ensure the client fetches fresh data shortly after the cache expires:

| Backend TTL | Frontend staleTime | refetchInterval |
|---|---|---|
| 5 min | `4 * 60 * 1000` (4 min) | `5 * 60 * 1000` |
| 30 min | `30 * 60 * 1000` | `30 * 60 * 1000` |
| 1 hr | `55 * 60 * 1000` | `60 * 60 * 1000` |
| 4 hr | `4 * 60 * 60 * 1000` | omit |
| 6 hr | `5 * 60 * 60 * 1000` | omit |
