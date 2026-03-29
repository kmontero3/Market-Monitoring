# Financial Modeling Skill

Use this skill when building new financial metric endpoints, computing valuation ratios, designing DCF models, or interpreting financial statement data for the Market Monitor backend.

## When to Load This Skill
- Adding new valuation endpoints (P/E, EV/EBITDA, DCF, PEG)
- Building earnings quality scoring
- Designing financial ratio tables or summary cards
- Interpreting what a financial metric means before implementing it

---

## Valuation Model Patterns

### DCF (Discounted Cash Flow)
```python
# Inputs from yfinance .info
fcf = info.get("freeCashflow", 0)           # trailing free cash flow
growth_rate = info.get("revenueGrowth", 0.05)  # proxy for near-term FCF growth
terminal_growth = 0.025                         # long-run GDP growth rate
wacc = 0.09                                     # weighted average cost of capital (estimate)
periods = 5

# Project FCF
projected = [fcf * (1 + growth_rate) ** t for t in range(1, periods + 1)]

# Terminal value (Gordon Growth Model)
terminal_value = projected[-1] * (1 + terminal_growth) / (wacc - terminal_growth)

# Discount everything
pv_fcfs = sum(cf / (1 + wacc) ** t for t, cf in enumerate(projected, 1))
pv_terminal = terminal_value / (1 + wacc) ** periods
intrinsic_value = pv_fcfs + pv_terminal

# Per share
shares = info.get("sharesOutstanding", 1)
intrinsic_per_share = intrinsic_value / shares
```
> **Caveat**: DCF is highly sensitive to WACC and terminal growth assumptions. Present as an estimate range, not a point value. Always show the current price vs intrinsic value spread.

---

## Ratio Interpretation Guide

| Ratio | Formula | Low is | High is | Sector note |
|---|---|---|---|---|
| P/E (trailing) | price / trailingEps | Cheap or declining earnings | Expensive or high growth | Tech: 25–40 normal; Utilities: 15–20 normal |
| Forward P/E | price / forwardEps | Market expects earnings growth | Market skeptical of growth | Compare to 5-yr avg P/E for context |
| P/B | price / bookValue | Near or below asset value | Growth premium | Banks: P/B 1–2 fair; SaaS: P/B irrelevant |
| EV/EBITDA | EV / ebitda | Undervalued / capital-light | Capital-intensive or expensive | 8–12x = fair for industrials; 15–25x = growth tech |
| PEG | P/E / growth_rate | Growth not priced in | Growth fully priced or expensve | <1.0 often considered undervalued |
| Debt/Equity | totalDebt / equity | Conservative leverage | High leverage risk | >2.0 = elevated; varies by sector |
| Current Ratio | currentAssets / currentLiabilities | Liquidity risk | Excess idle assets | <1.0 = potential cash flow issue |

---

## Earnings Quality Checklist

Run these checks when interpreting Finnhub earnings data:

### Red Flags (potential manipulation or deterioration)
1. **Accrual ratio high**: Net income significantly exceeds operating cash flow
   - `accrual_ratio = (net_income - operating_cash_flow) / total_assets`
   - Flag if > 0.05
2. **AR growth > Revenue growth**: `accountsReceivable` growing faster than `totalRevenue` suggests aggressive recognition
3. **Gross margin compression**: `grossMargins` falling while revenue grows — pricing power erosion
4. **Non-GAAP adjustment spread**: Large difference between GAAP and non-GAAP EPS without clear one-time items
5. **Days Sales Outstanding (DSO) rising**: `(accountsReceivable / revenue) * 365` — rising DSO = slower collections

### Green Flags (high earnings quality)
1. FCF/Net income ratio > 1.0 — cash conversion is strong
2. Consistent gross margin expansion — operating leverage at work
3. Revenue growth with stable or improving operating margin
4. Earnings surprise trend: consecutive positive surprises from Finnhub data

---

## yfinance Fields Reference (always use `.get()` with defaults)
```python
info = ticker.info
pe       = info.get("trailingPE", None)
fwd_pe   = info.get("forwardPE", None)
pb       = info.get("priceToBook", None)
ev_ebitda= info.get("enterpriseToEbitda", None)
peg      = info.get("pegRatio", None)
roe      = info.get("returnOnEquity", None)
roa      = info.get("returnOnAssets", None)
margins  = {
    "gross":     info.get("grossMargins", None),
    "operating": info.get("operatingMargins", None),
    "net":       info.get("profitMargins", None),
}
```

## Constraints
- NEVER hardcode WACC or growth rates — expose them as parameters with sensible defaults
- ALWAYS `.get(key, None)` on yfinance `.info` — keys are unstable across versions
- Flag `None` values explicitly in the API response rather than computing with them (avoid silent NaN propagation)
- Ratios involving EPS should handle `eps == 0` to avoid division by zero
- DCF output should always include sensitivity: show intrinsic value at ±1% WACC and ±1% growth
