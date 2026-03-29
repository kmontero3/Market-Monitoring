from cachetools import TTLCache

# Market data — refreshes every 5 minutes
MARKET_CACHE: TTLCache = TTLCache(maxsize=20, ttl=300)

# Economic data (yields) — refreshes every hour
ECONOMIC_CACHE: TTLCache = TTLCache(maxsize=20, ttl=3600)

# PCE — refreshes every 6 hours (monthly release)
PCE_CACHE: TTLCache = TTLCache(maxsize=5, ttl=21600)

# Stock price / technicals / options — 5 minutes
STOCK_CACHE: TTLCache = TTLCache(maxsize=500, ttl=300)

# Fundamentals: earnings, insiders, analysts — 4 hours
FUNDAMENTAL_CACHE: TTLCache = TTLCache(maxsize=500, ttl=14400)

# News — 30 minutes
NEWS_CACHE: TTLCache = TTLCache(maxsize=500, ttl=1800)

# SEC EDGAR financial statements — 12 hours (quarterly filing cadence)
EDGAR_CACHE: TTLCache = TTLCache(maxsize=200, ttl=43200)
