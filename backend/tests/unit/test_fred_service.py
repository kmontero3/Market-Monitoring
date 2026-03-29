import pytest
import pandas as pd
from unittest.mock import patch, MagicMock


def make_fred_series(values: list[float], start: str = "2025-01-01") -> pd.Series:
    dates = pd.date_range(start, periods=len(values), freq="W")
    return pd.Series(values, index=dates)


# ── get_yields ─────────────────────────────────────────────────────────────────

@patch("app.services.fred_service._fred_client", None)
@patch("app.services.fred_service.Fred")
def test_get_yields_shape(mock_fred_cls):
    from app.services.fred_service import get_yields
    mock_fred = MagicMock()
    mock_fred.get_series.side_effect = [
        make_fred_series([3.9, 4.0, 4.1]),  # DGS2
        make_fred_series([4.3, 4.4, 4.5]),  # DGS10
    ]
    mock_fred_cls.return_value = mock_fred
    result = get_yields("3mo")
    assert "two_year" in result
    assert "ten_year" in result
    assert "latest" in result
    assert result["latest"]["two_year"] == 4.1
    assert result["latest"]["ten_year"] == 4.5
    assert len(result["two_year"]) == 3

@patch("app.services.fred_service._fred_client", None)
@patch("app.services.fred_service.Fred")
def test_get_yields_nan_gaps_handled(mock_fred_cls):
    from app.services.fred_service import get_yields
    mock_fred = MagicMock()
    mock_fred.get_series.side_effect = [
        pd.Series([3.9, float("nan"), 4.1], index=pd.date_range("2025-01-01", periods=3, freq="W")),
        make_fred_series([4.4, 4.5]),
    ]
    mock_fred_cls.return_value = mock_fred
    result = get_yields("3mo")
    # NaN should be dropped — only 2 items in two_year
    assert len(result["two_year"]) == 2


# ── get_yield_spread ───────────────────────────────────────────────────────────

@patch("app.services.fred_service._fred_client", None)
@patch("app.services.fred_service.Fred")
def test_get_yield_spread_inverted(mock_fred_cls):
    from app.services.fred_service import get_yield_spread
    mock_fred = MagicMock()
    mock_fred.get_series.return_value = make_fred_series([-0.3, -0.2, -0.1])
    mock_fred_cls.return_value = mock_fred
    result = get_yield_spread("3mo")
    assert result["is_inverted"] is True
    assert result["latest"] == pytest.approx(-0.1, abs=0.01)

@patch("app.services.fred_service._fred_client", None)
@patch("app.services.fred_service.Fred")
def test_get_yield_spread_normal(mock_fred_cls):
    from app.services.fred_service import get_yield_spread
    mock_fred = MagicMock()
    mock_fred.get_series.return_value = make_fred_series([0.3, 0.4, 0.5])
    mock_fred_cls.return_value = mock_fred
    result = get_yield_spread("3mo")
    assert result["is_inverted"] is False


# ── get_pce ────────────────────────────────────────────────────────────────────

@patch("app.services.fred_service._fred_client", None)
@patch("app.services.fred_service.Fred")
def test_get_pce_shape(mock_fred_cls):
    from app.services.fred_service import get_pce
    # Monthly series — need ≥13 points to compute 12-month pct_change
    dates = pd.date_range("2024-01-01", periods=25, freq="MS")
    values = [100.0 + i * 0.3 for i in range(25)]
    mock_fred = MagicMock()
    mock_fred.get_series.return_value = pd.Series(values, index=dates)
    mock_fred_cls.return_value = mock_fred
    result = get_pce()
    assert "latest_yoy" in result
    assert "latest_date" in result
    assert "history" in result
    assert result["latest_yoy"] is not None
