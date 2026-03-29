# Financial Data Analysis Skill

Use this skill when processing financial time series data — working with yfinance OHLCV, FRED economic series, pandas DataFrames, or numpy arrays for the Market Monitor backend services.

## When to Load This Skill
- Writing or reviewing service functions in `yfinance_service.py`, `fred_service.py`
- Processing OHLCV data, rolling window calculations, or indicator math
- Handling NaN gaps, timezone issues, or MultiIndex DataFrames from yfinance
- Building new series transformations (returns, correlations, rolling stats)

---

## yfinance Data Patterns

### Single Ticker OHLCV
```python
import yfinance as yf

ticker = yf.Ticker("AAPL")

# .history() — preferred for OHLCV; always strip timezone
df = ticker.history(period="1y", interval="1d")
df.index = df.index.tz_localize(None)    # REQUIRED — index is timezone-aware by default

# Column access
opens   = df["Open"]
closes  = df["Close"]
volumes = df["Volume"]
```

### Multi-Ticker Download (sectors, batch price)
```python
# yf.download returns MultiIndex columns when more than one ticker
raw = yf.download(["SPY", "QQQ", "IWM"], period="1y", auto_adjust=True)

# Access single field across all tickers
closes = raw["Close"]          # DataFrame: index=date, cols=[SPY, QQQ, IWM]
closes.index = closes.index.tz_localize(None)

# Access single ticker's close
spy_close = closes["SPY"]
```

### Rolling Technical Indicators (pandas idioms used in this project)
```python
# RSI-14
delta = closes.diff()
gain  = delta.clip(lower=0).rolling(14).mean()
loss  = (-delta.clip(upper=0)).rolling(14).mean()
rs    = gain / loss
rsi   = 100 - (100 / (1 + rs))

# Bollinger Bands (20-period, 2σ)
sma20  = closes.rolling(20).mean()
std20  = closes.rolling(20).std()
bb_upper = sma20 + 2 * std20
bb_lower = sma20 - 2 * std20

# ATR-14
high_low   = df["High"] - df["Low"]
high_close = (df["High"] - df["Close"].shift()).abs()
low_close  = (df["Low"]  - df["Close"].shift()).abs()
tr  = pd.concat([high_low, high_close, low_close], axis=1).max(axis=1)
atr = tr.rolling(14).mean()
```

### Getting the Latest Single Value Safely
```python
def _last_valid(series: pd.Series):
    """Return last non-NaN value or None."""
    s = series.dropna()
    return float(s.iloc[-1]) if not s.empty else None
```

---

## FRED Series Patterns

### Fetching and Cleaning
```python
from fredapi import Fred
fred = Fred(api_key=settings.FRED_API_KEY)

series = fred.get_series("DGS10", observation_start="2020-01-01")
series = series.dropna()                          # REQUIRED — FRED has NaN gaps
series.index = pd.to_datetime(series.index)       # ensure DatetimeIndex

# Convert to list of dicts for API response
data = [{"date": str(d.date()), "value": round(float(v), 4)}
        for d, v in series.items()]
```

### PCE Year-over-Year Calculation
```python
pce = fred.get_series("PCEPILFE").dropna()
pce_yoy = pce.pct_change(12) * 100    # 12-period (monthly → YoY%)
pce_yoy = pce_yoy.dropna()
```

### Yield Spread
```python
dgs2  = fred.get_series("DGS2").dropna()
dgs10 = fred.get_series("DGS10").dropna()
spread = (dgs10 - dgs2).dropna()    # positive = normal, negative = inverted
```

---

## Return Calculations

```python
# Simple returns (for display, % change)
simple_returns = closes.pct_change().dropna()

# Log returns (for statistics — additive, normally distributed)
log_returns = np.log(closes / closes.shift(1)).dropna()

# Cumulative return from start
cumulative = (1 + simple_returns).cumprod() - 1

# Annualized volatility (realized)
realized_vol = log_returns.rolling(20).std() * np.sqrt(252)
```

---

## Risk Metric Calculations

```python
# Historical VaR 95%
var_95 = float(log_returns.quantile(0.05))   # 5th percentile of daily log returns

# Sharpe Ratio (annualized, risk-free from FRED DGS3MO or hardcoded)
rf_daily = 0.05 / 252   # ~5% annual risk-free rate → daily
mean_daily = log_returns.mean()
std_daily  = log_returns.std()
sharpe = (mean_daily - rf_daily) / std_daily * np.sqrt(252)

# Beta vs SPY
spy_returns = np.log(spy_close / spy_close.shift(1)).dropna()
aligned = pd.concat([log_returns, spy_returns], axis=1).dropna()
cov_matrix = aligned.cov()
beta = cov_matrix.iloc[0, 1] / cov_matrix.iloc[1, 1]
```

---

## DataFrame Hygiene Rules

| Rule | Why |
|---|---|
| Always `.dropna()` FRED series before use | FRED has structural NaN gaps on weekends/holidays |
| Always `.tz_localize(None)` on yfinance index | yfinance returns timezone-aware DatetimeIndex; JSON serialization will fail |
| Use `.get()` on `ticker.info` — never direct key access | `.info` dict keys change across yfinance versions |
| `.clip()` before rolling mean in RSI | Avoids negative values poisoning gain/loss series |
| Check `df.empty` before `.iloc[-1]` | Prevents IndexError on short date ranges |
| Use `float()` when returning numpy values | `np.float64` is not JSON-serializable natively |

## Constraints
- DO NOT use `df["Close"][-1]` — use `df["Close"].iloc[-1]` (positional indexing is safer)
- DO NOT return raw pandas objects from service functions — convert to `dict` or `list`
- DO NOT mix timezone-aware and timezone-naive datetimes in the same DataFrame
- ALWAYS handle the case where a rolling window hasn't filled yet (`NaN` at start of series)
