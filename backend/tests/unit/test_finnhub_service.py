import pytest
from unittest.mock import patch, MagicMock


@patch("app.services.finnhub_service._client", None)
@patch("app.services.finnhub_service.finnhub.Client")
def test_get_earnings_surprises_shape(mock_client_cls):
    from app.services.finnhub_service import get_earnings_surprises
    mock_client = MagicMock()
    mock_client.company_earnings.return_value = [
        {"period": "2025-12-31", "actual": 2.1, "estimate": 2.0, "surprise": 0.1, "surprisePercent": 5.0},
        {"period": "2025-09-30", "actual": 1.9, "estimate": 1.8, "surprise": 0.1, "surprisePercent": 5.5},
    ]
    mock_client_cls.return_value = mock_client
    result = get_earnings_surprises("AAPL")
    assert len(result) == 2
    assert result[0]["period"] == "2025-12-31"
    assert result[0]["actual"] == 2.1
    assert result[0]["surprise_percent"] == 5.0


@patch("app.services.finnhub_service._client", None)
@patch("app.services.finnhub_service.finnhub.Client")
def test_get_earnings_surprises_empty(mock_client_cls):
    from app.services.finnhub_service import get_earnings_surprises
    mock_client = MagicMock()
    mock_client.company_earnings.return_value = []
    mock_client_cls.return_value = mock_client
    result = get_earnings_surprises("AAPL")
    assert result == []


@patch("app.services.finnhub_service._client", None)
@patch("app.services.finnhub_service.finnhub.Client")
def test_get_earnings_surprises_api_error_returns_empty(mock_client_cls):
    from app.services.finnhub_service import get_earnings_surprises
    mock_client = MagicMock()
    mock_client.company_earnings.side_effect = Exception("API error")
    mock_client_cls.return_value = mock_client
    result = get_earnings_surprises("AAPL")
    assert result == []


@patch("app.services.finnhub_service._client", None)
@patch("app.services.finnhub_service.finnhub.Client")
def test_get_analyst_ratings_shape(mock_client_cls):
    from app.services.finnhub_service import get_analyst_ratings
    mock_client = MagicMock()
    mock_client.recommendation_trends.return_value = [
        {"period": "2026-03-01", "strongBuy": 20, "buy": 10, "hold": 5, "sell": 1, "strongSell": 0}
    ]
    mock_client.price_target.return_value = {
        "targetMean": 220.0, "targetHigh": 260.0, "targetLow": 180.0, "targetMedian": 215.0
    }
    mock_client_cls.return_value = mock_client
    result = get_analyst_ratings("AAPL")
    assert "trends" in result
    assert "price_target" in result
    assert result["price_target"]["mean"] == 220.0
    assert result["trends"][0]["strong_buy"] == 20


@patch("app.services.finnhub_service._client", None)
@patch("app.services.finnhub_service.finnhub.Client")
def test_get_insider_transactions_shape(mock_client_cls):
    from app.services.finnhub_service import get_insider_transactions
    mock_client = MagicMock()
    mock_client.stock_insider_transactions.return_value = {
        "data": [
            {"name": "Cook Tim", "share": 10000, "transactionPrice": 185.0,
             "transactionDate": "2026-03-15", "transactionCode": "S"}
        ]
    }
    mock_client_cls.return_value = mock_client
    result = get_insider_transactions("AAPL")
    assert len(result) == 1
    assert result[0]["name"] == "Cook Tim"
    assert result[0]["is_buy"] is False


@patch("app.services.finnhub_service._client", None)
@patch("app.services.finnhub_service.finnhub.Client")
def test_get_insider_transactions_buy_flag(mock_client_cls):
    from app.services.finnhub_service import get_insider_transactions
    mock_client = MagicMock()
    mock_client.stock_insider_transactions.return_value = {
        "data": [
            {"name": "Adams Jane", "share": 5000, "transactionPrice": 180.0,
             "transactionDate": "2026-03-10", "transactionCode": "P"}
        ]
    }
    mock_client_cls.return_value = mock_client
    result = get_insider_transactions("AAPL")
    assert result[0]["is_buy"] is True
