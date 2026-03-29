---
name: testing-strategy
description: "Use when writing, reviewing, or planning any tests for this codebase. Covers pytest unit tests with mocked external APIs, httpx integration tests against FastAPI routers, Vitest + React Testing Library component tests, MSW API mocking, Playwright E2E tests, and Locust performance tests. Triggers: test, pytest, vitest, playwright, locust, mock, fixture, integration test, component test, E2E, coverage, spec."
---

# Testing Strategy Skill

## Test Types and Locations
| Type | Tool | Location |
|---|---|---|
| Backend unit | pytest | `backend/tests/unit/` |
| Backend integration | pytest + httpx | `backend/tests/integration/` |
| Frontend component | Vitest + React Testing Library | `frontend/src/__tests__/` |
| E2E | Playwright | `e2e/` |
| Performance/load | Locust | `load_tests/` |

## Required Installs (if not yet done)
```bash
# Backend
pip install pytest pytest-asyncio pytest-mock pytest-cov

# Frontend
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom msw @playwright/test

# After installing Playwright:
npx playwright install

# Performance
pip install locust
```

---

## Backend Unit Tests — Exact Mock Targets

### Mocking yfinance
```python
from unittest.mock import patch, MagicMock
import pandas as pd

@patch("app.services.yfinance_service.yf.Ticker")
def test_get_stock_summary(mock_ticker):
    mock_info = {
        "shortName": "Apple Inc.",
        "currentPrice": 150.0,
        "regularMarketPreviousClose": 148.0,
        "fiftyTwoWeekHigh": 200.0,
        "fiftyTwoWeekLow": 120.0,
        "volume": 50_000_000,
    }
    mock_ticker.return_value.info = mock_info
    result = get_stock_summary("AAPL")
    assert result["ticker"] == "AAPL"
    assert result["price"] == 150.0
```

### Mocking fredapi
```python
from unittest.mock import patch, MagicMock
import pandas as pd

@patch("app.services.fred_service.Fred")
def test_get_yields(mock_fred_class):
    mock_fred = MagicMock()
    mock_fred.get_series.return_value = pd.Series(
        [4.5, 4.6, 4.7],
        index=pd.to_datetime(["2025-01-01", "2025-01-02", "2025-01-03"])
    )
    mock_fred_class.return_value = mock_fred
    result = get_yields("1mo")
    assert "two_year" in result
    assert "ten_year" in result
```

### Mocking Finnhub
```python
from unittest.mock import patch, MagicMock

@patch("app.services.finnhub_service.finnhub.Client")
def test_get_earnings_surprises(mock_client_class):
    mock_client = MagicMock()
    mock_client.company_earnings.return_value = [
        {"period": "2024-12-31", "actual": 2.10, "estimate": 2.00, "surprise": 0.10, "surprisePercent": 5.0}
    ]
    mock_client_class.return_value = mock_client
    result = get_earnings_surprises("AAPL")
    assert len(result) == 1
    assert result[0]["period"] == "2024-12-31"
```

---

## Backend Integration Tests — FastAPI TestClient

```python
import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from unittest.mock import patch

@pytest.mark.asyncio
async def test_market_overview():
    with patch("app.services.yfinance_service.yf.download") as mock_dl:
        # set up mock DataFrame...
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get("/api/market/overview")
    assert response.status_code == 200
    data = response.json()
    assert "sp500" in data
    assert "vix" in data
```

**Integration test coverage targets:**
- `/api/market/overview` — response has `sp500.price`, `sp500.change_pct`, `vix.level`
- `/api/market/sectors?timeframe=1d` — returns list, each item has `ticker`, `name`, `change_pct`
- `/api/economic/yields?period=3mo` — has `two_year`, `ten_year`, `latest`
- `/api/stocks/AAPL/summary` — has `ticker`, `price`, `change_pct`
- `/api/stocks/INVALID$$$/summary` — returns 400
- `/api/stocks/UNKNOWNTICKER999/summary` — returns 404 or 500

---

## Frontend Component Tests — Vitest + React Testing Library

### Vitest config (vitest.config.ts)
```ts
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: './src/__tests__/setup.ts',
    globals: true,
  },
});
```

### Setup file (src/__tests__/setup.ts)
```ts
import '@testing-library/jest-dom';
import { server } from './mocks/server';
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### MSW handler pattern (src/__tests__/mocks/handlers.ts)
```ts
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('http://localhost:8000/api/market/overview', () =>
    HttpResponse.json({
      sp500: { price: 5000, change_abs: 10, change_pct: 0.2 },
      vix: { level: 18.5, change: -0.3 },
    })
  ),
  http.get('http://localhost:8000/api/stocks/:ticker/summary', ({ params }) =>
    HttpResponse.json({
      ticker: params.ticker,
      name: 'Test Corp',
      price: 150.0,
      change_abs: 2.0,
      change_pct: 1.35,
      high_52w: 200.0,
      low_52w: 120.0,
      volume: 50000000,
      avg_volume_20d: 48000000,
    })
  ),
];
```

### Component test pattern
```tsx
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MarketSummaryBar } from '../components/dashboard/MarketSummaryBar';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

test('renders S&P 500 price', async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <MarketSummaryBar />
    </QueryClientProvider>
  );
  expect(await screen.findByText(/5,000/)).toBeInTheDocument();
});
```

---

## Playwright E2E Tests

### Core flows to cover
```ts
// e2e/dashboard.spec.ts
test('dashboard loads market summary bar', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await expect(page.getByText(/S&P 500/i)).toBeVisible();
  await expect(page.getByText(/VIX/i)).toBeVisible();
});

// e2e/stock-page.spec.ts
test('search and navigate to stock page', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.getByPlaceholder(/search/i).fill('AAPL');
  await page.getByText('Apple Inc.').click();
  await expect(page).toHaveURL(/\/stock\/AAPL/);
  await expect(page.getByText(/AAPL/)).toBeVisible();
});
```

### Playwright config (playwright.config.ts)
```ts
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:5173',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
});
```

---

## Locust Performance Tests

Target the endpoints by expected traffic volume:

```python
# load_tests/locustfile.py
from locust import HttpUser, task, between

class MarketMonitorUser(HttpUser):
    wait_time = between(1, 3)

    @task(5)   # heaviest traffic
    def market_overview(self):
        self.client.get("/api/market/overview")

    @task(3)
    def stock_summary(self):
        self.client.get("/api/stocks/AAPL/summary")

    @task(2)
    def ohlcv(self):
        self.client.get("/api/stocks/AAPL/ohlcv?period=3mo&interval=1d")

    @task(1)   # cached 1hr — low traffic expected
    def yields(self):
        self.client.get("/api/economic/yields?period=3mo")

    @task(1)
    def sectors(self):
        self.client.get("/api/market/sectors?timeframe=1d")
```

Run with: `locust -f load_tests/locustfile.py --host http://localhost:8000`
