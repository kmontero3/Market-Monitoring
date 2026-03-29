import pytest
import pandas as pd
import numpy as np
from unittest.mock import patch, MagicMock


def make_close_df(symbols: list[str], values: dict[str, list[float]]) -> pd.DataFrame:
    """Build a MultiIndex-style Close DataFrame as yfinance.download returns."""
    dates = pd.date_range("2026-01-01", periods=max(len(v) for v in values.values()), freq="B")
    data = {sym: pd.Series(values[sym], index=dates[:len(values[sym])]) for sym in symbols}
    return pd.DataFrame(data)


# ── _pct_change ────────────────────────────────────────────────────────────────

def test_pct_change_positive():
    from app.services.yfinance_service import _pct_change
    assert _pct_change(100.0, 110.0) == 10.0

def test_pct_change_negative():
    from app.services.yfinance_service import _pct_change
    assert _pct_change(100.0, 90.0) == -10.0

def test_pct_change_zero_base():
    from app.services.yfinance_service import _pct_change
    assert _pct_change(0.0, 50.0) == 0.0


# ── get_market_overview ────────────────────────────────────────────────────────

@patch("app.services.yfinance_service.yf.download")
def test_get_market_overview_shape(mock_dl):
    from app.services.yfinance_service import get_market_overview
    dates = pd.date_range("2026-01-01", periods=3, freq="B")
    close_df = pd.DataFrame({
        "^GSPC": pd.Series([5000.0, 5050.0, 5100.0], index=dates),
        "^VIX":  pd.Series([18.0,   18.5,   19.0],   index=dates),
    })
    mock_result = MagicMock()
    mock_result.__getitem__ = MagicMock(return_value=close_df)
    mock_dl.return_value = mock_result
    result = get_market_overview()
    assert "sp500" in result
    assert "vix" in result
    assert result["sp500"]["price"] == 5100.0
    assert result["vix"]["level"] == 19.0

@patch("app.services.yfinance_service.yf.download")
def test_get_market_overview_change_pct(mock_dl):
    from app.services.yfinance_service import get_market_overview
    dates = pd.date_range("2026-01-01", periods=2, freq="B")
    close_df = pd.DataFrame({
        "^GSPC": pd.Series([5000.0, 5100.0], index=dates),
        "^VIX":  pd.Series([20.0, 21.0], index=dates),
    })
    mock_result = MagicMock()
    mock_result.__getitem__ = MagicMock(return_value=close_df)
    mock_dl.return_value = mock_result
    result = get_market_overview()
    assert result["sp500"]["change_pct"] == 2.0
    assert result["sp500"]["change_abs"] == 100.0


# ── get_sector_performance ─────────────────────────────────────────────────────

@patch("app.services.yfinance_service.yf.download")
def test_get_sector_performance_sorted(mock_dl):
    from app.services.yfinance_service import get_sector_performance, SECTOR_ETFS
    dates = pd.date_range("2026-01-01", periods=3, freq="B")
    # Give XLK +5%, XLE +1%, everything else flat
    close_data = {}
    for sym in SECTOR_ETFS:
        if sym == "XLK":
            close_data[sym] = [100.0, 102.0, 105.0]
        elif sym == "XLE":
            close_data[sym] = [60.0, 60.5, 60.6]
        else:
            close_data[sym] = [50.0, 50.0, 50.0]
    close_df = pd.DataFrame(
        {sym: pd.Series(v, index=dates) for sym, v in close_data.items()}
    )
    mock_result = MagicMock()
    mock_result.__getitem__ = MagicMock(return_value=close_df)
    mock_dl.return_value = mock_result
    results = get_sector_performance("1d")
    assert results[0]["ticker"] == "XLK"
    assert results[0]["rank"] == 1
    assert results[0]["change_pct"] > results[1]["change_pct"]

@patch("app.services.yfinance_service.yf.download")
def test_get_sector_performance_returns_all_sectors(mock_dl):
    from app.services.yfinance_service import get_sector_performance, SECTOR_ETFS
    dates = pd.date_range("2026-01-01", periods=2, freq="B")
    close_df = pd.DataFrame(
        {sym: pd.Series([50.0, 51.0], index=dates) for sym in SECTOR_ETFS}
    )
    mock_result = MagicMock()
    mock_result.__getitem__ = MagicMock(return_value=close_df)
    mock_dl.return_value = mock_result
    results = get_sector_performance("1d")
    assert len(results) == len(SECTOR_ETFS)


# ── get_stock_summary ──────────────────────────────────────────────────────────

@patch("app.services.yfinance_service.yf.Ticker")
def test_get_stock_summary_shape(mock_ticker_cls):
    from app.services.yfinance_service import get_stock_summary
    dates = pd.date_range("2025-01-01", periods=252, freq="B")
    hist_df = pd.DataFrame({
        "Open":   [148.0] * 252,
        "High":   [155.0] * 252,
        "Low":    [140.0] * 252,
        "Close":  [148.0] * 251 + [150.0],
        "Volume": [50_000_000] * 252,
    }, index=dates)
    mock_ticker = MagicMock()
    mock_ticker.history.return_value = hist_df
    mock_ticker.info = {"shortName": "Apple Inc."}
    mock_ticker_cls.return_value = mock_ticker
    result = get_stock_summary("AAPL")
    assert result["ticker"] == "AAPL"
    assert result["price"] == 150.0
    assert result["high_52w"] == 155.0
    assert result["low_52w"] == 140.0
    assert "change_pct" in result

@patch("app.services.yfinance_service.yf.Ticker")
def test_get_stock_summary_empty_raises(mock_ticker_cls):
    from app.services.yfinance_service import get_stock_summary
    mock_ticker = MagicMock()
    mock_ticker.history.return_value = pd.DataFrame()
    mock_ticker_cls.return_value = mock_ticker
    with pytest.raises(ValueError, match="No data found"):
        get_stock_summary("FAKEXXX")


# ── get_stock_technicals ───────────────────────────────────────────────────────

@patch("app.services.yfinance_service.yf.Ticker")
def test_get_stock_technicals_keys(mock_ticker_cls):
    from app.services.yfinance_service import get_stock_technicals
    dates = pd.date_range("2025-01-01", periods=252, freq="B")
    prices = pd.Series(
        [100.0 + i * 0.1 for i in range(252)], index=dates, name="Close"
    )
    hist_df = pd.DataFrame({
        "Open": prices - 1,
        "High": prices + 1,
        "Low": prices - 1,
        "Close": prices,
        "Volume": pd.Series([1_000_000] * 252, index=dates),
    })
    mock_ticker = MagicMock()
    mock_ticker.history.return_value = hist_df
    mock_ticker_cls.return_value = mock_ticker
    result = get_stock_technicals("AAPL")
    for key in ("rsi_14", "sma_20", "sma_50", "ema_12", "bb_upper", "bb_lower", "atr_14"):
        assert key in result, f"Missing key: {key}"

@patch("app.services.yfinance_service.yf.Ticker")
def test_get_stock_technicals_empty_raises(mock_ticker_cls):
    from app.services.yfinance_service import get_stock_technicals
    mock_ticker_cls.return_value.history.return_value = pd.DataFrame()
    with pytest.raises(ValueError):
        get_stock_technicals("FAKEXXX")


# ── _rsi helper ────────────────────────────────────────────────────────────────

def test_rsi_midpoint():
    from app.services.yfinance_service import _rsi
    # Flat prices → equal gains and losses → RSI ~50
    close = pd.Series([100.0] * 30)
    result = _rsi(close, 14)
    assert 40 <= result <= 60

def test_rsi_all_up():
    from app.services.yfinance_service import _rsi
    # Always rising → RSI high
    close = pd.Series([float(i) for i in range(1, 31)])
    result = _rsi(close, 14)
    assert result > 80
