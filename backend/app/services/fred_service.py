from datetime import datetime, timedelta

import pandas as pd
from fredapi import Fred

from app.config import settings

_fred_client: Fred | None = None


def _fred() -> Fred:
    global _fred_client
    if _fred_client is None:
        _fred_client = Fred(api_key=settings.fred_api_key)
    return _fred_client


def _period_to_start(period: str) -> datetime:
    days_map = {
        "1mo": 40,
        "3mo": 100,
        "6mo": 190,
        "1y": 380,
        "2y": 750,
        "5y": 1850,
    }
    days = days_map.get(period, 100)
    return datetime.today() - timedelta(days=days)


def _series_to_list(s: pd.Series) -> list[dict]:
    return [
        {"date": dt.strftime("%Y-%m-%d"), "value": round(float(v), 3)}
        for dt, v in s.dropna().items()
    ]


def get_yields(period: str = "3mo") -> dict:
    start = _period_to_start(period)
    fred = _fred()

    two_year = fred.get_series("DGS2", observation_start=start)
    ten_year = fred.get_series("DGS10", observation_start=start)

    two_year_clean = two_year.dropna()
    ten_year_clean = ten_year.dropna()

    return {
        "two_year": _series_to_list(two_year_clean),
        "ten_year": _series_to_list(ten_year_clean),
        "latest": {
            "two_year": round(float(two_year_clean.iloc[-1]), 3) if not two_year_clean.empty else None,
            "ten_year": round(float(ten_year_clean.iloc[-1]), 3) if not ten_year_clean.empty else None,
        },
    }


def get_yield_spread(period: str = "3mo") -> dict:
    start = _period_to_start(period)
    fred = _fred()

    spread = fred.get_series("T10Y2Y", observation_start=start)
    spread_clean = spread.dropna()
    latest_val = float(spread_clean.iloc[-1]) if not spread_clean.empty else 0.0

    return {
        "spread": _series_to_list(spread_clean),
        "latest": round(latest_val, 3),
        "is_inverted": latest_val < 0,
    }


def get_pce() -> dict:
    # PCE is a monthly series — fetch 3 years to show a meaningful trend
    start = datetime.today() - timedelta(days=365 * 3)
    fred = _fred()

    pce = fred.get_series("PCEPILFE", observation_start=start)
    # Year-over-year percentage change
    pce_yoy = pce.pct_change(12) * 100
    pce_yoy_clean = pce_yoy.dropna()

    return {
        "latest_yoy": round(float(pce_yoy_clean.iloc[-1]), 2) if not pce_yoy_clean.empty else None,
        "latest_date": pce_yoy_clean.index[-1].strftime("%Y-%m-%d") if not pce_yoy_clean.empty else None,
        "history": _series_to_list(pce_yoy_clean),
    }


_RATE_SERIES: list[tuple[str, str]] = [
    ("DGS2",  "2Y"),
    ("DGS5",  "5Y"),
    ("DGS10", "10Y"),
    ("DGS30", "30Y"),
]


def get_rate_bar_data() -> list[dict]:
    """Return current Treasury yields with daily bps change, sorted by change_bps descending."""
    start = datetime.today() - timedelta(days=14)  # 14 days to guarantee 2 valid trading days
    fred = _fred()

    rates: list[dict] = []
    for series_id, label in _RATE_SERIES:
        try:
            s = fred.get_series(series_id, observation_start=start).dropna()
            if len(s) < 2:
                continue
            prev  = float(s.iloc[-2])
            last  = float(s.iloc[-1])
            chg_bps = round((last - prev) * 100, 1)
            rates.append({
                "label":      label,
                "value":      round(last, 3),
                "change_bps": chg_bps,
                "change_pct": round((last / prev - 1) * 100, 3) if prev != 0 else 0.0,
            })
        except Exception:
            continue

    rates.sort(key=lambda x: x["change_bps"], reverse=True)
    return rates
