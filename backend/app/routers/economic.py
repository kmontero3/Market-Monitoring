from fastapi import APIRouter, HTTPException, Query

from app.cache import ECONOMIC_CACHE, PCE_CACHE
from app.services.fred_service import get_pce, get_yield_spread, get_yields

router = APIRouter()

_VALID_PERIODS = "^(1mo|3mo|6mo|1y|2y|5y)$"


@router.get("/yields")
def treasury_yields(period: str = Query("3mo", pattern=_VALID_PERIODS)):
    key = f"yields:{period}"
    if key in ECONOMIC_CACHE:
        return ECONOMIC_CACHE[key]
    try:
        result = get_yields(period)
        ECONOMIC_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/yield-spread")
def yield_spread(period: str = Query("3mo", pattern=_VALID_PERIODS)):
    key = f"spread:{period}"
    if key in ECONOMIC_CACHE:
        return ECONOMIC_CACHE[key]
    try:
        result = get_yield_spread(period)
        ECONOMIC_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pce")
def pce_data():
    key = "pce"
    if key in PCE_CACHE:
        return PCE_CACHE[key]
    try:
        result = get_pce()
        PCE_CACHE[key] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
