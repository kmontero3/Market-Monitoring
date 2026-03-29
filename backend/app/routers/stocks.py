import re

from fastapi import APIRouter, HTTPException, Query

from app.cache import EDGAR_CACHE, FUNDAMENTAL_CACHE, NEWS_CACHE, STOCK_CACHE
from app.services.finnhub_service import (
    get_analyst_ratings,
    get_company_news,
    get_earnings_surprises,
    get_insider_transactions,
)
from app.services.edgar_service import get_three_statement_model
from app.services.yfinance_service import (
    get_stock_ohlcv,
    get_stock_options,
    get_stock_summary,
    get_stock_technicals,
    search_tickers,
)

router = APIRouter()

# Restrict ticker symbols to safe characters only
_TICKER_RE = re.compile(r"^[A-Za-z0-9\^\.\-]{1,20}$")

_VALID_PERIOD = "^(1d|5d|1mo|3mo|6mo|1y|2y|5y|max)$"
_VALID_INTERVAL = "^(1m|5m|15m|30m|60m|1d|1wk|1mo)$"


def _validate_ticker(ticker: str) -> str:
    ticker = ticker.strip().upper()
    if not _TICKER_RE.match(ticker):
        raise HTTPException(status_code=400, detail="Invalid ticker symbol")
    return ticker


@router.get("/stocks/{ticker}/summary")
def stock_summary(ticker: str):
    ticker = _validate_ticker(ticker)
    key = f"summary:{ticker}"
    if key in STOCK_CACHE:
        return STOCK_CACHE[key]
    try:
        result = get_stock_summary(ticker)
        STOCK_CACHE[key] = result
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/ohlcv")
def stock_ohlcv(
    ticker: str,
    period: str = Query("3mo", pattern=_VALID_PERIOD),
    interval: str = Query("1d", pattern=_VALID_INTERVAL),
):
    ticker = _validate_ticker(ticker)
    key = f"ohlcv:{ticker}:{period}:{interval}"
    if key in STOCK_CACHE:
        return STOCK_CACHE[key]
    try:
        result = get_stock_ohlcv(ticker, period, interval)
        STOCK_CACHE[key] = result
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/technicals")
def stock_technicals(ticker: str):
    ticker = _validate_ticker(ticker)
    key = f"technicals:{ticker}"
    if key in STOCK_CACHE:
        return STOCK_CACHE[key]
    try:
        result = get_stock_technicals(ticker)
        STOCK_CACHE[key] = result
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/earnings")
def stock_earnings(ticker: str):
    ticker = _validate_ticker(ticker)
    key = f"earnings:{ticker}"
    if key in FUNDAMENTAL_CACHE:
        return FUNDAMENTAL_CACHE[key]
    try:
        result = get_earnings_surprises(ticker)
        FUNDAMENTAL_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/insiders")
def stock_insiders(ticker: str):
    ticker = _validate_ticker(ticker)
    key = f"insiders:{ticker}"
    if key in FUNDAMENTAL_CACHE:
        return FUNDAMENTAL_CACHE[key]
    try:
        result = get_insider_transactions(ticker)
        FUNDAMENTAL_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/analysts")
def stock_analysts(ticker: str):
    ticker = _validate_ticker(ticker)
    key = f"analysts:{ticker}"
    if key in FUNDAMENTAL_CACHE:
        return FUNDAMENTAL_CACHE[key]
    try:
        result = get_analyst_ratings(ticker)
        FUNDAMENTAL_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/news")
def stock_news(ticker: str):
    ticker = _validate_ticker(ticker)
    key = f"news:{ticker}"
    if key in NEWS_CACHE:
        return NEWS_CACHE[key]
    try:
        result = get_company_news(ticker)
        NEWS_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/options")
def stock_options(ticker: str):
    ticker = _validate_ticker(ticker)
    key = f"options:{ticker}"
    if key in STOCK_CACHE:
        return STOCK_CACHE[key]
    try:
        result = get_stock_options(ticker)
        STOCK_CACHE[key] = result
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search")
def search(q: str = Query(..., min_length=1, max_length=50)):
    # Sanitize query — strip control characters
    q = q.strip()
    try:
        return search_tickers(q)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stocks/{ticker}/financials")
def stock_financials(ticker: str):
    ticker = _validate_ticker(ticker)
    key = f"financials:{ticker}"
    if key in EDGAR_CACHE:
        return EDGAR_CACHE[key]
    try:
        result = get_three_statement_model(ticker)
        EDGAR_CACHE[key] = result
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
