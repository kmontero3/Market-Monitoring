# Equity Research Skill

Use this skill when interpreting or displaying earnings surprises, analyst ratings, insider transactions, or building equity research summary views for the Market Monitor frontend and backend.

## When to Load This Skill
- Building or reviewing EarningsTable, AnalystPanel, InsiderFeed components
- Designing new analyst/earnings endpoints
- Interpreting what Finnhub data means for display decisions
- Adding earnings quality scoring, consensus tracking, or sentiment signals

---

## Earnings Surprises (Finnhub `company_earnings`)

### Data Shape
```python
# Finnhub returns up to 8 quarters
{
  "actual": 1.42,       # reported EPS
  "estimate": 1.35,     # consensus EPS estimate
  "period": "2024-09-30",
  "surprise": 0.07,     # actual - estimate
  "surprisePercent": 5.19  # (surprise / abs(estimate)) * 100
}
```

### Interpretation Rules
| surprisePercent | Signal |
|---|---|
| > +5% | Strong beat — positive momentum signal |
| +1% to +5% | Modest beat — in-line with expectations |
| -1% to +1% | In-line |
| -1% to -5% | Modest miss |
| < -5% | Significant miss — negative signal |

### Earnings Trend Patterns to Surface in UI
- **3+ consecutive beats**: Earnings momentum — analysts likely underestimating
- **3+ consecutive misses**: Analyst estimates likely being revised down (estimate revision risk)
- **Beat but guidance cut**: Often more important than the beat itself — flag this
- **Estimate revision direction**: If estimates are rising quarter-over-quarter, positive sentiment

---

## Analyst Ratings (Finnhub `recommendation_trends`)

### Data Shape (4-month rolling window)
```python
{
  "buy": 12,
  "hold": 8,
  "period": "2024-12-01",
  "sell": 2,
  "strongBuy": 5,
  "strongSell": 1
}
```

### Consensus Score Calculation
```python
def consensus_score(rec: dict) -> float:
    """
    Score from 1 (Strong Sell) to 5 (Strong Buy).
    Weighted mean of rating counts.
    """
    weights = {
        "strongBuy": 5,
        "buy": 4,
        "hold": 3,
        "sell": 2,
        "strongSell": 1,
    }
    total_weight = sum(rec.get(k, 0) * v for k, v in weights.items())
    total_count = sum(rec.get(k, 0) for k in weights)
    return round(total_weight / total_count, 2) if total_count > 0 else None

# Labels for display:
# 4.5–5.0 → Strong Buy
# 3.5–4.4 → Buy
# 2.5–3.4 → Hold
# 1.5–2.4 → Sell
# 1.0–1.4 → Strong Sell
```

### Trend Signal
Compare current month vs prior month consensus score:
- Score rising month-over-month → analyst upgrade cycle
- Score falling → downgrade cycle — often precedes price weakness

---

## Insider Transactions (Finnhub `stock_insider_transactions`)

### Data Shape
```python
{
  "name": "John Smith",
  "share": 10000,       # shares transacted (positive = buy, negative = sell)
  "change": 10000,
  "transactionDate": "2024-11-15",
  "transactionCode": "P",  # P = purchase, S = sale, A = award, M = option exercise
  "value": 1450000.0    # USD value
}
```

### Transaction Code Interpretation
| Code | Meaning | Signal Weight |
|---|---|---|
| P | Open-market purchase | **High** — insiders buying with own money |
| S | Open-market sale | Medium — may be diversification, not bearish |
| A | Grant/Award | Low — compensation, not opinion |
| M | Option exercise | Low — mechanical, not informational |
| G | Gift | None |

### Insider Sentiment Score
```python
# Only use P (purchases) and S (open-market sales) for signal
# Weight by transaction value
buy_value  = sum(t["value"] for t in transactions if t["transactionCode"] == "P")
sell_value = sum(abs(t["value"]) for t in transactions if t["transactionCode"] == "S")

net_sentiment = (buy_value - sell_value) / (buy_value + sell_value + 1)
# +1.0 = pure buying, -1.0 = pure selling, 0 = neutral
```

### Display Rules for InsiderFeed Component
- Highlight P transactions in green, S transactions in amber (not red — sales are ambiguous)
- Show transaction value in human-readable format ($1.4M, not $1400000)
- Cluster transactions within 5 days as a single "cluster" event
- Surface cluster buys prominently — multiple insiders buying in same window is a strong signal

---

## Price Target Analysis (Finnhub `price_target`)

```python
{
  "targetHigh": 210.0,
  "targetLow": 145.0,
  "targetMean": 182.5,
  "targetMedian": 185.0,
  "lastUpdated": "2024-12-01"
}
```

### Display Calculations
```python
current_price = summary["current_price"]
upside_mean   = (target_mean - current_price) / current_price * 100
upside_high   = (target_high - current_price) / current_price * 100
downside_low  = (target_low  - current_price) / current_price * 100

# Show as: "Consensus target $182.50 (+8.3% upside)"
# Show range bar: [low ---- current ---- mean ---- high]
```

---

## Constraints
- NEVER show raw `surprisePercent` without a label — always pair with a human-readable interpretation
- ONLY use transaction codes P and S for insider sentiment scoring — ignore A, M, G
- Analyst consensus should show total analyst count alongside the label (e.g., "Buy (18 analysts)")
- Always display the `period` date for earnings data — stale data is misleading
- Finnhub free tier: `earnings_surprises` returns last 4–8 quarters; `recommendation_trends` returns 4 months
