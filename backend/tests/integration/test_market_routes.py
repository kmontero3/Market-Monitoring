import pytest
import pandas as pd
from unittest.mock import MagicMock, patch
from httpx import AsyncClient, ASGITransport
from app.main import app
from app import cache as cache_module


@pytest.fixture(autouse=True)
def clear_caches():
    """Flush all TTLCaches before each test to prevent cross-test pollution."""
    cache_module.MARKET_CACHE.clear()
    cache_module.ECONOMIC_CACHE.clear()
    cache_module.PCE_CACHE.clear()
    cache_module.STOCK_CACHE.clear()
    cache_module.FUNDAMENTAL_CACHE.clear()
    cache_module.NEWS_CACHE.clear()
    cache_module.EDGAR_CACHE.clear()
    yield


@pytest.mark.asyncio
async def test_health():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


@pytest.mark.asyncio
@patch("app.services.yfinance_service.yf.download")
async def test_market_overview_200(mock_dl):
    dates = pd.date_range("2026-01-01", periods=3, freq="B")
    close_df = pd.DataFrame({
        "^GSPC": [5000.0, 5050.0, 5100.0],
        "^VIX": [18.0, 18.5, 19.0],
    }, index=dates)
    mock_result = MagicMock()
    mock_result.__getitem__ = MagicMock(return_value=close_df)
    mock_dl.return_value = mock_result

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/market/overview")
    assert r.status_code == 200
    data = r.json()
    assert "sp500" in data
    assert "vix" in data
    assert isinstance(data["sp500"]["price"], float)
    assert isinstance(data["vix"]["level"], float)


@pytest.mark.asyncio
async def test_invalid_ticker_returns_400():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/stocks/INVALID!!!/summary")
    assert r.status_code == 400


@pytest.mark.asyncio
async def test_ticker_too_long_returns_400():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/stocks/AVERYLONGTICKERTHATISTOLONG/summary")
    assert r.status_code == 400


@pytest.mark.asyncio
@patch("app.services.yfinance_service.yf.Ticker")
async def test_stock_summary_200(mock_ticker_cls):
    dates = pd.date_range("2025-01-01", periods=252, freq="B")
    hist_df = pd.DataFrame({
        "Open": [148.0] * 252,
        "High": [155.0] * 252,
        "Low": [140.0] * 252,
        "Close": [148.0] * 251 + [150.0],
        "Volume": [50_000_000] * 252,
    }, index=dates)
    mock_ticker = MagicMock()
    mock_ticker.history.return_value = hist_df
    mock_ticker.info = {"shortName": "Apple Inc."}
    mock_ticker_cls.return_value = mock_ticker

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/stocks/AAPL/summary")
    assert r.status_code == 200
    data = r.json()
    assert data["ticker"] == "AAPL"
    assert data["price"] == 150.0


@pytest.mark.asyncio
@patch("app.services.yfinance_service.yf.Ticker")
async def test_stock_not_found_returns_404(mock_ticker_cls):
    mock_ticker_cls.return_value.history.return_value = pd.DataFrame()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/stocks/XYZNOTREAL/summary")
    assert r.status_code == 404


@pytest.mark.asyncio
@patch("app.services.fred_service._fred_client", None)
@patch("app.services.fred_service.Fred")
async def test_yields_200(mock_fred_cls):
    mock_fred = MagicMock()
    dates = pd.date_range("2025-10-01", periods=10, freq="W")
    mock_fred.get_series.return_value = pd.Series(
        [3.9, 4.0, 4.05, 4.1, 4.15, 4.2, 4.1, 4.0, 3.95, 3.9], index=dates
    )
    mock_fred_cls.return_value = mock_fred
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/economic/yields?period=3mo")
    assert r.status_code == 200
    data = r.json()
    assert "two_year" in data
    assert "ten_year" in data
    assert "latest" in data


@pytest.mark.asyncio
async def test_invalid_period_yields_422():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/economic/yields?period=1wk")
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_invalid_timeframe_sectors_422():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/market/sectors?timeframe=10y")
    assert r.status_code == 422


@pytest.mark.asyncio
@patch("app.services.finnhub_service._client", None)
@patch("app.services.finnhub_service.finnhub.Client")
async def test_earnings_200(mock_finnhub_cls):
    mock_client = MagicMock()
    mock_client.company_earnings.return_value = [
        {"period": "2025-12-31", "actual": 2.1, "estimate": 2.0, "surprise": 0.1, "surprisePercent": 5.0}
    ]
    mock_finnhub_cls.return_value = mock_client
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/stocks/AAPL/earnings")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


@pytest.mark.asyncio
async def test_cache_hit_returns_same_result():
    """Second call to an endpoint with cached data should return from cache without calling service."""
    from app.cache import STOCK_CACHE
    STOCK_CACHE["summary:CACHED"] = {
        "ticker": "CACHED", "name": "Cache Corp", "price": 99.0,
        "change_abs": 0.0, "change_pct": 0.0,
        "high_52w": 110.0, "low_52w": 80.0,
        "volume": 1000000, "avg_volume_20d": 900000,
    }
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/stocks/CACHED/summary")
    assert r.status_code == 200
    assert r.json()["name"] == "Cache Corp"
