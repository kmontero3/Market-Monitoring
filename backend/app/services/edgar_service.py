"""SEC EDGAR XBRL data service — 3-statement financial model.

Data pipeline:
  ticker → CIK  (www.sec.gov/files/company_tickers.json)
         → company facts  (data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json)
         → parse us-gaap XBRL concepts for 4 most-recent annual fiscal periods

ETF / non-equity guard runs first via yfinance quoteType.
Rate limit: SEC asks ≤10 req/s. EDGAR_CACHE (12 hr TTL) keeps this well under.
"""

from typing import Optional

import requests
import yfinance as yf

_HEADERS = {
    "User-Agent": "MarketMonitor/1.0 research@marketmonitor.local",
    "Accept-Encoding": "gzip, deflate",
}

_NON_EQUITY = {
    "ETF", "FUND", "MUTUALFUND", "INDEX",
    "CURRENCY", "CRYPTOCURRENCY", "FUTURE", "OPTION",
}

# Module-level CIK map: populated once per process, never re-fetched
_CIK_MAP: dict[str, str] = {}


# ── CIK helpers ───────────────────────────────────────────────────────────────

def _ensure_cik_map() -> None:
    global _CIK_MAP
    if _CIK_MAP:
        return
    resp = requests.get(
        "https://www.sec.gov/files/company_tickers.json",
        headers=_HEADERS,
        timeout=20,
    )
    resp.raise_for_status()
    for entry in resp.json().values():
        _CIK_MAP[entry["ticker"].upper()] = str(entry["cik_str"]).zfill(10)


def _get_cik(ticker: str) -> str:
    _ensure_cik_map()
    cik = _CIK_MAP.get(ticker.upper())
    if not cik:
        raise ValueError(f"No SEC filing found for ticker: {ticker}")
    return cik


# ── EDGAR company facts ───────────────────────────────────────────────────────

def _get_company_facts(cik: str) -> dict:
    resp = requests.get(
        f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json",
        headers=_HEADERS,
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json()


# ── XBRL concept extractors ───────────────────────────────────────────────────

def _extract_annual_flow(us_gaap: dict, concepts: list[str]) -> dict[str, float]:
    """
    Income statement / cash flow: duration facts from 10-K filings, fp='FY'.
    Tries each concept name in order; returns first non-empty result.
    Deduplicates by period end date (most recently filed entry wins).
    """
    for concept in concepts:
        if concept not in us_gaap:
            continue
        units = us_gaap[concept].get("units", {})
        entries = (
            units.get("USD")
            or units.get("USD/shares")
            or units.get("shares")
            or []
        )
        annual = [
            e for e in entries
            if e.get("form") in ("10-K", "10-K/A") and e.get("fp") == "FY"
        ]
        if not annual:
            continue
        best: dict[str, dict] = {}
        for e in annual:
            end = e.get("end", "")
            if end and (end not in best or e.get("filed", "") > best[end].get("filed", "")):
                best[end] = e
        if best:
            return {end: e["val"] for end, e in best.items()}
    return {}


def _extract_annual_snapshot(us_gaap: dict, concepts: list[str]) -> dict[str, float]:
    """
    Balance sheet: instant (point-in-time) facts from 10-K filings only.
    Using 10-K ensures dates align with the income statement anchor periods.
    """
    for concept in concepts:
        if concept not in us_gaap:
            continue
        entries = us_gaap[concept].get("units", {}).get("USD", [])
        annual = [e for e in entries if e.get("form") in ("10-K", "10-K/A")]
        if not annual:
            continue
        best: dict[str, dict] = {}
        for e in annual:
            end = e.get("end", "")
            if end and (end not in best or e.get("filed", "") > best[end].get("filed", "")):
                best[end] = e
        if best:
            return {end: e["val"] for end, e in best.items()}
    return {}


def _pick(data: dict, periods: list[str]) -> dict[str, Optional[float]]:
    return {p: data.get(p) for p in periods}


# ── Public service function ───────────────────────────────────────────────────

def get_three_statement_model(ticker: str) -> dict:
    # 1. Guard: reject ETFs, indices, funds
    yt = yf.Ticker(ticker)
    info = yt.info or {}
    quote_type = info.get("quoteType", "").upper()
    if quote_type in _NON_EQUITY:
        raise ValueError(
            f"{ticker} is not a common stock (quoteType: {quote_type}). "
            "3-statement models are only available for equity securities."
        )

    # 2. CIK lookup
    cik = _get_cik(ticker)

    # 3. Fetch EDGAR company facts (~5-20 MB for large companies)
    facts = _get_company_facts(cik)
    us_gaap = facts.get("facts", {}).get("us-gaap", {})
    entity_name = facts.get("entityName", ticker)

    # ── Income Statement ──────────────────────────────────────────────────────
    revenue = _extract_annual_flow(us_gaap, [
        "Revenues",
        "RevenueFromContractWithCustomerExcludingAssessedTax",
        "RevenueFromContractWithCustomerIncludingAssessedTax",
        "SalesRevenueNet",
        "SalesRevenueGoodsNet",
        "RevenuesNetOfInterestExpense",
    ])
    cost_of_revenue = _extract_annual_flow(us_gaap, [
        "CostOfRevenue",
        "CostOfGoodsAndServicesSold",
        "CostOfGoodsAndServiceExcludingDepreciationDepletionAndAmortization",
        "CostOfGoodsSold",
    ])
    gross_profit = _extract_annual_flow(us_gaap, ["GrossProfit"])
    rd = _extract_annual_flow(us_gaap, [
        "ResearchAndDevelopmentExpense",
        "ResearchAndDevelopmentExpenseExcludingAcquiredInProcessCost",
    ])
    sga = _extract_annual_flow(us_gaap, ["SellingGeneralAndAdministrativeExpense"])
    operating_income = _extract_annual_flow(us_gaap, ["OperatingIncomeLoss"])
    interest_expense = _extract_annual_flow(us_gaap, [
        "InterestExpense",
        "InterestAndDebtExpense",
    ])
    pretax_income = _extract_annual_flow(us_gaap, [
        "IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest",
        "IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments",
    ])
    income_tax = _extract_annual_flow(us_gaap, ["IncomeTaxExpenseBenefit"])
    net_income = _extract_annual_flow(us_gaap, [
        "NetIncomeLoss",
        "NetIncomeLossAvailableToCommonStockholdersBasic",
    ])
    eps_basic = _extract_annual_flow(us_gaap, ["EarningsPerShareBasic"])
    eps_diluted = _extract_annual_flow(us_gaap, ["EarningsPerShareDiluted"])
    shares_basic = _extract_annual_flow(us_gaap, [
        "WeightedAverageNumberOfSharesOutstandingBasic",
    ])
    shares_diluted = _extract_annual_flow(us_gaap, [
        "WeightedAverageNumberOfDilutedSharesOutstanding",
    ])

    # ── Balance Sheet ─────────────────────────────────────────────────────────
    cash = _extract_annual_snapshot(us_gaap, [
        "CashAndCashEquivalentsAtCarryingValue",
        "CashCashEquivalentsAndShortTermInvestments",
    ])
    accounts_receivable = _extract_annual_snapshot(us_gaap, [
        "AccountsReceivableNetCurrent",
        "ReceivablesNetCurrent",
    ])
    inventory = _extract_annual_snapshot(us_gaap, [
        "InventoryNet",
        "InventoryFinishedGoodsNetOfReserves",
    ])
    current_assets = _extract_annual_snapshot(us_gaap, ["AssetsCurrent"])
    ppe = _extract_annual_snapshot(us_gaap, [
        "PropertyPlantAndEquipmentNet",
        "PropertyPlantAndEquipmentAndFinanceLeaseRightOfUseAssetAfterAccumulatedDepreciationAndAmortization",
    ])
    goodwill = _extract_annual_snapshot(us_gaap, ["Goodwill"])
    total_assets = _extract_annual_snapshot(us_gaap, ["Assets"])
    accounts_payable = _extract_annual_snapshot(us_gaap, [
        "AccountsPayableCurrent",
        "AccountsPayableAndAccruedLiabilitiesCurrent",
    ])
    current_liabilities = _extract_annual_snapshot(us_gaap, ["LiabilitiesCurrent"])
    long_term_debt = _extract_annual_snapshot(us_gaap, [
        "LongTermDebt",
        "LongTermDebtNoncurrent",
    ])
    total_liabilities = _extract_annual_snapshot(us_gaap, ["Liabilities"])
    shareholders_equity = _extract_annual_snapshot(us_gaap, [
        "StockholdersEquity",
        "StockholdersEquityAttributableToParent",
    ])
    retained_earnings = _extract_annual_snapshot(us_gaap, [
        "RetainedEarningsAccumulatedDeficit",
    ])

    # ── Cash Flow Statement ───────────────────────────────────────────────────
    operating_cf = _extract_annual_flow(us_gaap, [
        "NetCashProvidedByUsedInOperatingActivities",
        "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations",
    ])
    capex = _extract_annual_flow(us_gaap, [
        "PaymentsToAcquirePropertyPlantAndEquipment",
        "PaymentsForCapitalImprovements",
    ])
    investing_cf = _extract_annual_flow(us_gaap, [
        "NetCashProvidedByUsedInInvestingActivities",
    ])
    financing_cf = _extract_annual_flow(us_gaap, [
        "NetCashProvidedByUsedInFinancingActivities",
    ])
    dna = _extract_annual_flow(us_gaap, [
        "DepreciationDepletionAndAmortization",
        "DepreciationAndAmortization",
    ])
    sbc = _extract_annual_flow(us_gaap, [
        "ShareBasedCompensation",
        "AllocatedShareBasedCompensationExpense",
    ])
    net_change_cash = _extract_annual_flow(us_gaap, [
        "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalentsPeriodIncreaseDecreaseIncludingExchangeRateEffect",
        "CashAndCashEquivalentsPeriodIncreaseDecrease",
        "IncreaseDecreaseInCashAndCashEquivalents",
    ])

    # ── Determine 4 most-recent annual periods (anchored to net income) ───────
    anchor = net_income if net_income else revenue
    if not anchor:
        raise ValueError(f"Insufficient EDGAR XBRL data found for {ticker}.")
    periods = sorted(anchor.keys(), reverse=True)[:4]

    # ── Derived metrics ───────────────────────────────────────────────────────
    gp_out: dict[str, Optional[float]] = {}
    ebitda_out: dict[str, Optional[float]] = {}
    fcf_out: dict[str, Optional[float]] = {}

    for p in periods:
        # Gross profit: prefer reported; derive from revenue - COGS if missing
        if p in gross_profit:
            gp_out[p] = gross_profit[p]
        else:
            rev_ = revenue.get(p)
            cogs_ = cost_of_revenue.get(p)
            gp_out[p] = (rev_ - cogs_) if rev_ is not None and cogs_ is not None else None

        # EBITDA = operating income + D&A
        oi_ = operating_income.get(p)
        dna_ = dna.get(p)
        ebitda_out[p] = (oi_ + dna_) if oi_ is not None and dna_ is not None else None

        # FCF = operating CF - capex (capex in EDGAR reported as positive outflow)
        ocf_ = operating_cf.get(p)
        cap_ = capex.get(p)
        fcf_out[p] = (ocf_ - cap_) if ocf_ is not None and cap_ is not None else None

    return {
        "ticker": ticker,
        "entity_name": entity_name,
        "period_type": "annual",
        "periods": periods,
        "income_statement": {
            "revenue": _pick(revenue, periods),
            "cost_of_revenue": _pick(cost_of_revenue, periods),
            "gross_profit": gp_out,
            "research_and_development": _pick(rd, periods),
            "selling_general_admin": _pick(sga, periods),
            "operating_income": _pick(operating_income, periods),
            "ebitda": ebitda_out,
            "interest_expense": _pick(interest_expense, periods),
            "pretax_income": _pick(pretax_income, periods),
            "income_tax": _pick(income_tax, periods),
            "net_income": _pick(net_income, periods),
            "eps_basic": _pick(eps_basic, periods),
            "eps_diluted": _pick(eps_diluted, periods),
            "shares_basic": _pick(shares_basic, periods),
            "shares_diluted": _pick(shares_diluted, periods),
        },
        "balance_sheet": {
            "cash_and_equivalents": _pick(cash, periods),
            "accounts_receivable": _pick(accounts_receivable, periods),
            "inventory": _pick(inventory, periods),
            "current_assets": _pick(current_assets, periods),
            "property_plant_equipment": _pick(ppe, periods),
            "goodwill": _pick(goodwill, periods),
            "total_assets": _pick(total_assets, periods),
            "accounts_payable": _pick(accounts_payable, periods),
            "current_liabilities": _pick(current_liabilities, periods),
            "long_term_debt": _pick(long_term_debt, periods),
            "total_liabilities": _pick(total_liabilities, periods),
            "retained_earnings": _pick(retained_earnings, periods),
            "shareholders_equity": _pick(shareholders_equity, periods),
        },
        "cash_flow_statement": {
            "operating_cash_flow": _pick(operating_cf, periods),
            "depreciation_amortization": _pick(dna, periods),
            "stock_based_compensation": _pick(sbc, periods),
            "capital_expenditures": _pick(capex, periods),
            "free_cash_flow": fcf_out,
            "investing_cash_flow": _pick(investing_cf, periods),
            "financing_cash_flow": _pick(financing_cf, periods),
            "net_change_in_cash": _pick(net_change_cash, periods),
        },
        "metadata": {
            "currency": "USD",
            "fiscal_year_end": info.get("lastFiscalYearEnd", ""),
            "market_cap": info.get("marketCap"),
            "cik": cik,
        },
    }
