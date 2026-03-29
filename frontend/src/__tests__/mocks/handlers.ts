import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('http://localhost:8000/api/market/ticker-bar', () =>
    HttpResponse.json({
      indices: [
        { label: 'S&P 500', value: 5100.0, change_abs: 50.0, change_pct: 0.99 },
        { label: 'VIX',     value: 18.5,   change_abs: -0.3, change_pct: -1.6 },
      ],
      rates: [
        { label: '10Y', value: 4.42, change_bps: 3.5,  change_pct: 0.08 },
        { label: '2Y',  value: 3.96, change_bps: -1.0, change_pct: -0.03 },
      ],
      sectors: [
        { label: 'Energy',     ticker: 'XLE', value: 62.56, change_pct: 1.69 },
        { label: 'Technology', ticker: 'XLK', value: 210.0, change_pct: -0.5 },
      ],
    })
  ),

  http.get('http://localhost:8000/api/market/overview', () =>
    HttpResponse.json({
      sp500: { price: 5100.0, change_abs: 50.0, change_pct: 0.99 },
      vix: { level: 18.5, change: -0.3 },
    })
  ),

  http.get('http://localhost:8000/api/market/sectors', () =>
    HttpResponse.json([
      { ticker: 'XLK', name: 'Technology', price: 210.0, change_pct: -0.5, rank: 1 },
      { ticker: 'XLE', name: 'Energy',     price: 62.56, change_pct: 1.69, rank: 2 },
    ])
  ),

  http.get('http://localhost:8000/api/stocks/:ticker/summary', ({ params }) =>
    HttpResponse.json({
      ticker: String(params.ticker).toUpperCase(),
      name: 'Apple Inc.',
      price: 185.0,
      change_abs: 2.5,
      change_pct: 1.37,
      high_52w: 220.0,
      low_52w: 150.0,
      volume: 55_000_000,
      avg_volume_20d: 52_000_000,
    })
  ),

  http.get('http://localhost:8000/api/stocks/:ticker/news', () =>
    HttpResponse.json([
      {
        headline: 'Apple Reports Record Earnings',
        source: 'WSJ',
        url: 'https://wsj.com/article/1',
        datetime: 1743120000,
        summary: 'Apple beat estimates for the fourth quarter.',
      },
    ])
  ),

  http.get('http://localhost:8000/api/stocks/:ticker/earnings', () =>
    HttpResponse.json([
      { period: '2025-12-31', actual: 2.1, estimate: 2.0, surprise: 0.1, surprise_percent: 5.0 },
    ])
  ),
];
