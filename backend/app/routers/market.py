from fastapi import APIRouter, HTTPException, Query

from app.cache import MARKET_CACHE
from app.services.yfinance_service import get_market_overview, get_sector_performance

router = APIRouter()


@router.get("/overview")
def market_overview():
    key = "overview"
    if key in MARKET_CACHE:
        return MARKET_CACHE[key]
    try:
        result = get_market_overview()
        MARKET_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sectors")
def sector_performance(
    timeframe: str = Query("1d", pattern="^(1d|1w|1m|3m|6m|1y)$"),
):
    key = f"sectors:{timeframe}"
    if key in MARKET_CACHE:
        return MARKET_CACHE[key]
    try:
        result = get_sector_performance(timeframe)
        MARKET_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
