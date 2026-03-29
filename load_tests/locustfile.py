"""
Locust performance test suite for Market Monitor API.

Run:
    cd load_tests
    locust -f locustfile.py --host http://localhost:8000

Open http://localhost:8089 to configure users and spawn rate.
Recommended baseline: 50 users, spawn rate 5/s, run for 2 minutes.
"""
from locust import HttpUser, task, between


class DashboardUser(HttpUser):
    """Simulates a user viewing the dashboard — hits market + economic endpoints."""
    wait_time = between(2, 5)

    @task(5)
    def market_ticker_bar(self):
        self.client.get("/api/market/ticker-bar", name="/api/market/ticker-bar")

    @task(3)
    def market_sectors(self):
        self.client.get("/api/market/sectors?timeframe=1d", name="/api/market/sectors")

    @task(2)
    def economic_yields(self):
        self.client.get("/api/economic/yields?period=3mo", name="/api/economic/yields")

    @task(1)
    def yield_spread(self):
        self.client.get("/api/economic/yield-spread?period=3mo", name="/api/economic/yield-spread")

    @task(1)
    def pce(self):
        self.client.get("/api/economic/pce", name="/api/economic/pce")


class StockDetailUser(HttpUser):
    """Simulates a user viewing a stock detail page — hits all stock endpoints."""
    wait_time = between(3, 8)
    tickers = ["AAPL", "MSFT", "NVDA", "AMD", "TSLA"]

    def on_start(self):
        import random
        self.ticker = random.choice(self.tickers)

    @task(5)
    def stock_summary(self):
        self.client.get(f"/api/stocks/{self.ticker}/summary", name="/api/stocks/[ticker]/summary")

    @task(4)
    def stock_ohlcv(self):
        self.client.get(f"/api/stocks/{self.ticker}/ohlcv?period=3mo&interval=1d",
                        name="/api/stocks/[ticker]/ohlcv")

    @task(3)
    def stock_technicals(self):
        self.client.get(f"/api/stocks/{self.ticker}/technicals",
                        name="/api/stocks/[ticker]/technicals")

    @task(2)
    def stock_options(self):
        self.client.get(f"/api/stocks/{self.ticker}/options",
                        name="/api/stocks/[ticker]/options")

    @task(1)
    def stock_earnings(self):
        self.client.get(f"/api/stocks/{self.ticker}/earnings",
                        name="/api/stocks/[ticker]/earnings")

    @task(1)
    def stock_news(self):
        self.client.get(f"/api/stocks/{self.ticker}/news",
                        name="/api/stocks/[ticker]/news")

    @task(1)
    def stock_analysts(self):
        self.client.get(f"/api/stocks/{self.ticker}/analysts",
                        name="/api/stocks/[ticker]/analysts")
