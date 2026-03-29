import pytest
from app import cache as cache_module


@pytest.fixture(autouse=True)
def clear_all_caches():
    """Clear every TTLCache before each test to prevent state bleed."""
    cache_module.MARKET_CACHE.clear()
    cache_module.ECONOMIC_CACHE.clear()
    cache_module.PCE_CACHE.clear()
    cache_module.STOCK_CACHE.clear()
    cache_module.FUNDAMENTAL_CACHE.clear()
    cache_module.NEWS_CACHE.clear()
    try:
        cache_module.EDGAR_CACHE.clear()
    except AttributeError:
        pass
    yield
