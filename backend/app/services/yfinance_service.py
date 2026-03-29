import yfinance as yf
import pandas as pd
import numpy as np
import requests
from typing import Optional

SECTOR_ETFS: dict[str, str] = {
    "XLK": "Technology",
    "XLF": "Financials",
    "XLE": "Energy",
    "XLV": "Health Care",
    "XLC": "Comm. Services",
    "XLY": "Consumer Disc.",
    "XLP": "Consumer Staples",
    "XLI": "Industrials",
    "XLB": "Materials",
    "XLRE": "Real Estate",
    "XLU": "Utilities",
}

# How many trading days to look back for each timeframe label
_LOOKBACK_DAYS: dict[str, int] = {
    "1d": 1,
    "1w": 5,
    "1m": 21,
    "3m": 63,
    "6m": 126,
    "1y": 252,
}

# yfinance period string that covers the lookback window with enough buffer
_YF_PERIOD: dict[str, str] = {
    "1d": "5d",
    "1w": "1mo",
    "1m": "3mo",
    "3m": "6mo",
    "6m": "1y",
    "1y": "2y",
}


def _pct_change(first: float, last: float) -> float:
    if first == 0:
        return 0.0
    return round((last - first) / abs(first) * 100, 2)


def get_market_overview() -> dict:
    data = yf.download(
        ["^GSPC", "^VIX"],
        period="5d",
        interval="1d",
        auto_adjust=True,
        progress=False,
    )
    close = data["Close"]

    sp_series = close["^GSPC"].dropna()
    vix_series = close["^VIX"].dropna()

    sp_now = float(sp_series.iloc[-1])
    sp_prev = float(sp_series.iloc[-2])

    vix_now = float(vix_series.iloc[-1])
    vix_prev = float(vix_series.iloc[-2])

    return {
        "sp500": {
            "price": round(sp_now, 2),
            "change_abs": round(sp_now - sp_prev, 2),
            "change_pct": _pct_change(sp_prev, sp_now),
        },
        "vix": {
            "level": round(vix_now, 2),
            "change": round(vix_now - vix_prev, 2),
        },
    }


def get_sector_performance(timeframe: str = "1d") -> list[dict]:
    symbols = list(SECTOR_ETFS.keys())
    period = _YF_PERIOD.get(timeframe, "5d")
    lookback = _LOOKBACK_DAYS.get(timeframe, 1)

    data = yf.download(
        symbols,
        period=period,
        interval="1d",
        auto_adjust=True,
        progress=False,
    )
    close = data["Close"]

    results = []
    for sym in symbols:
        try:
            series = close[sym].dropna()
            if len(series) < 2:
                continue
            idx = min(lookback, len(series) - 1)
            first = float(series.iloc[-idx - 1])
            last = float(series.iloc[-1])
            results.append(
                {
                    "ticker": sym,
                    "name": SECTOR_ETFS[sym],
                    "price": round(last, 2),
                    "change_pct": _pct_change(first, last),
                }
            )
        except Exception:
            continue

    results.sort(key=lambda x: x["change_pct"], reverse=True)
    for i, r in enumerate(results):
        r["rank"] = i + 1

    return results


def get_stock_summary(ticker: str) -> dict:
    t = yf.Ticker(ticker.upper())
    hist = t.history(period="1y", interval="1d", auto_adjust=True)
    if hist.empty:
        raise ValueError(f"No data found for '{ticker}'")

    price = float(hist["Close"].iloc[-1])
    prev = float(hist["Close"].iloc[-2])
    high_52w = float(hist["High"].max())
    low_52w = float(hist["Low"].min())
    volume = int(hist["Volume"].iloc[-1])
    avg_volume = int(hist["Volume"].rolling(20).mean().iloc[-1])

    name = ticker.upper()
    try:
        info = t.fast_info
        name = getattr(info, "quote_type", ticker.upper()) or ticker.upper()
        # fast_info doesn't have shortName, try info with timeout protection
    except Exception:
        pass

    try:
        full_info = t.info
        name = full_info.get("shortName") or full_info.get("longName") or ticker.upper()
    except Exception:
        pass

    return {
        "ticker": ticker.upper(),
        "name": name,
        "price": round(price, 2),
        "change_abs": round(price - prev, 2),
        "change_pct": _pct_change(prev, price),
        "high_52w": round(high_52w, 2),
        "low_52w": round(low_52w, 2),
        "volume": volume,
        "avg_volume_20d": avg_volume,
    }


def get_stock_ohlcv(ticker: str, period: str = "3mo", interval: str = "1d") -> list[dict]:
    hist = yf.Ticker(ticker.upper()).history(period=period, interval=interval, auto_adjust=True)
    if hist.empty:
        raise ValueError(f"No data found for '{ticker}'")

    result = []
    for dt, row in hist.iterrows():
        result.append(
            {
                "time": dt.strftime("%Y-%m-%d"),
                "open": round(float(row["Open"]), 4),
                "high": round(float(row["High"]), 4),
                "low": round(float(row["Low"]), 4),
                "close": round(float(row["Close"]), 4),
                "volume": int(row["Volume"]),
            }
        )
    return result


def _rsi(series: pd.Series, period: int = 14) -> float:
    delta = series.diff()
    gain = delta.where(delta > 0, 0.0).rolling(period).mean()
    loss = (-delta.where(delta < 0, 0.0)).rolling(period).mean()
    rs = gain / loss
    rsi = 100 - (100 / (1 + rs))
    val = rsi.iloc[-1]
    return round(float(val), 2) if not np.isnan(val) else 50.0


def _atr(hist: pd.DataFrame, period: int = 14) -> float:
    high = hist["High"]
    low = hist["Low"]
    close = hist["Close"]
    prev_close = close.shift(1)
    tr = pd.concat(
        [
            high - low,
            (high - prev_close).abs(),
            (low - prev_close).abs(),
        ],
        axis=1,
    ).max(axis=1)
    val = tr.rolling(period).mean().iloc[-1]
    return round(float(val), 4) if not np.isnan(val) else 0.0


def _safe_float(series: pd.Series) -> Optional[float]:
    val = series.iloc[-1]
    return round(float(val), 4) if not np.isnan(val) else None


def get_stock_technicals(ticker: str) -> dict:
    hist = yf.Ticker(ticker.upper()).history(period="1y", interval="1d", auto_adjust=True)
    if hist.empty:
        raise ValueError(f"No data found for '{ticker}'")

    close = hist["Close"]
    volume = hist["Volume"]

    sma20 = close.rolling(20).mean()
    sma50 = close.rolling(50).mean()
    sma200 = close.rolling(200).mean()
    ema12 = close.ewm(span=12, adjust=False).mean()
    ema26 = close.ewm(span=26, adjust=False).mean()
    bb_mid = sma20
    bb_std = close.rolling(20).std()

    current_price = float(close.iloc[-1])

    return {
        "price": round(current_price, 4),
        "rsi_14": _rsi(close, 14),
        "sma_20": _safe_float(sma20),
        "sma_50": _safe_float(sma50),
        "sma_200": _safe_float(sma200),
        "ema_12": _safe_float(ema12),
        "ema_26": _safe_float(ema26),
        "atr_14": _atr(hist, 14),
        "bb_upper": _safe_float(bb_mid + 2 * bb_std),
        "bb_lower": _safe_float(bb_mid - 2 * bb_std),
        "bb_middle": _safe_float(bb_mid),
        "volume_20d_avg": int(volume.rolling(20).mean().iloc[-1]),
        "current_volume": int(volume.iloc[-1]),
    }


def get_stock_options(ticker: str) -> dict:
    t = yf.Ticker(ticker.upper())
    expirations = t.options

    if not expirations:
        return {
            "put_call_ratio_volume": None,
            "put_call_ratio_oi": None,
            "total_call_volume": 0,
            "total_put_volume": 0,
            "total_call_oi": 0,
            "total_put_oi": 0,
            "expirations": [],
        }

    hist = t.history(period="2d", auto_adjust=True)
    current_price = float(hist["Close"].iloc[-1]) if not hist.empty else None

    near_expirations = expirations[: min(4, len(expirations))]
    total_call_vol = 0
    total_put_vol = 0
    total_call_oi = 0
    total_put_oi = 0
    exp_data = []

    for exp in near_expirations:
        try:
            chain = t.option_chain(exp)
            c_vol = int(chain.calls["volume"].fillna(0).sum())
            p_vol = int(chain.puts["volume"].fillna(0).sum())
            c_oi = int(chain.calls["openInterest"].fillna(0).sum())
            p_oi = int(chain.puts["openInterest"].fillna(0).sum())

            atm_iv: Optional[float] = None
            if current_price is not None and not chain.calls.empty:
                calls_copy = chain.calls.copy()
                calls_copy = calls_copy[calls_copy["impliedVolatility"] > 0]
                if not calls_copy.empty:
                    calls_copy = calls_copy.assign(
                        dist=(calls_copy["strike"] - current_price).abs()
                    )
                    atm_row = calls_copy.loc[calls_copy["dist"].idxmin()]
                    iv_val = atm_row.get("impliedVolatility", None)
                    if iv_val is not None and not np.isnan(float(iv_val)):
                        atm_iv = round(float(iv_val) * 100, 2)

            total_call_vol += c_vol
            total_put_vol += p_vol
            total_call_oi += c_oi
            total_put_oi += p_oi

            exp_data.append(
                {
                    "expiration": exp,
                    "call_volume": c_vol,
                    "put_volume": p_vol,
                    "call_open_interest": c_oi,
                    "put_open_interest": p_oi,
                    "atm_iv_pct": atm_iv,
                }
            )
        except Exception:
            continue

    return {
        "put_call_ratio_volume": (
            round(total_put_vol / total_call_vol, 3) if total_call_vol > 0 else None
        ),
        "put_call_ratio_oi": (
            round(total_put_oi / total_call_oi, 3) if total_call_oi > 0 else None
        ),
        "total_call_volume": total_call_vol,
        "total_put_volume": total_put_vol,
        "total_call_oi": total_call_oi,
        "total_put_oi": total_put_oi,
        "expirations": exp_data,
    }


def search_tickers(query: str) -> list[dict]:
    url = "https://query2.finance.yahoo.com/v1/finance/search"
    params = {
        "q": query,
        "quotesCount": 10,
        "newsCount": 0,
        "listsCount": 0,
        "enableFuzzyQuery": True,
    }
    headers = {"User-Agent": "Mozilla/5.0"}
    try:
        resp = requests.get(url, params=params, headers=headers, timeout=6)
        resp.raise_for_status()
        quotes = resp.json().get("quotes", [])
        return [
            {
                "ticker": q.get("symbol", ""),
                "name": q.get("shortname") or q.get("longname") or "",
                "type": q.get("quoteType", ""),
                "exchange": q.get("exchange", ""),
            }
            for q in quotes
            if q.get("quoteType") in ("EQUITY", "ETF", "INDEX", "MUTUALFUND")
            and q.get("symbol")
        ]
    except Exception:
        return []


# Labels for the ticker bar
_INDEX_TICKERS: list[tuple[str, str]] = [
    ("^GSPC",  "S&P 500"),
    ("^IXIC",  "NASDAQ"),
    ("^DJI",   "DOW"),
    ("^RUT",   "RUSSELL 2K"),
    ("^VIX",   "VIX"),
]


def get_ticker_bar_data() -> tuple[list[dict], list[dict]]:
    """Return (indices, sectors) lists sorted by change_pct descending."""
    # ── Indices ──────────────────────────────────────────────────────────────
    idx_symbols = [t[0] for t in _INDEX_TICKERS]
    idx_label   = {t[0]: t[1] for t in _INDEX_TICKERS}

    all_symbols = idx_symbols + list(SECTOR_ETFS.keys())
    data = yf.download(
        all_symbols,
        period="5d",
        interval="1d",
        auto_adjust=True,
        progress=False,
    )
    close = data["Close"]

    indices: list[dict] = []
    for sym in idx_symbols:
        try:
            series = close[sym].dropna()
            if len(series) < 2:
                continue
            prev  = float(series.iloc[-2])
            last  = float(series.iloc[-1])
            chg   = round(last - prev, 2)
            pct   = _pct_change(prev, last)
            indices.append({
                "label":      idx_label[sym],
                "value":      round(last, 2),
                "change_abs": chg,
                "change_pct": pct,
            })
        except Exception:
            continue

    # Sort: largest gainers first. VIX rising = fear (negative for markets),
    # so sort by change_pct descending across the whole list.
    indices.sort(key=lambda x: x["change_pct"], reverse=True)

    # ── Sectors ──────────────────────────────────────────────────────────────
    sectors: list[dict] = []
    for sym, name in SECTOR_ETFS.items():
        try:
            series = close[sym].dropna()
            if len(series) < 2:
                continue
            prev = float(series.iloc[-2])
            last = float(series.iloc[-1])
            sectors.append({
                "label":      name,
                "ticker":     sym,
                "value":      round(last, 2),
                "change_pct": _pct_change(prev, last),
            })
        except Exception:
            continue

    sectors.sort(key=lambda x: x["change_pct"], reverse=True)
    return indices, sectors
