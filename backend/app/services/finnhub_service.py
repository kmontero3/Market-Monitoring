from datetime import datetime, timedelta

import finnhub

from app.config import settings

_client: finnhub.Client | None = None


def _get_client() -> finnhub.Client:
    global _client
    if _client is None:
        _client = finnhub.Client(api_key=settings.finnhub_api_key)
    return _client


def get_earnings_surprises(ticker: str) -> list[dict]:
    try:
        results = _get_client().company_earnings(ticker.upper(), limit=8)
        return [
            {
                "period": r.get("period", ""),
                "actual": r.get("actual"),
                "estimate": r.get("estimate"),
                "surprise": r.get("surprise"),
                "surprise_percent": r.get("surprisePercent"),
            }
            for r in (results or [])
        ]
    except Exception:
        return []


def get_insider_transactions(ticker: str) -> list[dict]:
    try:
        to_date = datetime.today().strftime("%Y-%m-%d")
        from_date = (datetime.today() - timedelta(days=365)).strftime("%Y-%m-%d")
        data = _get_client().stock_insider_transactions(ticker.upper(), _from=from_date, to=to_date)
        transactions = (data or {}).get("data", [])
        return [
            {
                "name": t.get("name", ""),
                "shares": t.get("share", 0),
                "price_per_share": t.get("transactionPrice", 0),
                "transaction_date": t.get("transactionDate", ""),
                "transaction_code": t.get("transactionCode", ""),
                "is_buy": t.get("transactionCode", "") == "P",
            }
            for t in transactions[:25]
        ]
    except Exception:
        return []


def get_analyst_ratings(ticker: str) -> dict:
    client = _get_client()
    try:
        trends = client.recommendation_trends(ticker.upper()) or []
    except Exception:
        trends = []

    price_target: dict | None = None
    try:
        pt = client.price_target(ticker.upper())
        if pt:
            price_target = {
                "mean": pt.get("targetMean"),
                "high": pt.get("targetHigh"),
                "low": pt.get("targetLow"),
                "median": pt.get("targetMedian"),
            }
    except Exception:
        pass

    return {
        "trends": [
            {
                "period": t.get("period", ""),
                "strong_buy": t.get("strongBuy", 0),
                "buy": t.get("buy", 0),
                "hold": t.get("hold", 0),
                "sell": t.get("sell", 0),
                "strong_sell": t.get("strongSell", 0),
            }
            for t in trends[:6]
        ],
        "price_target": price_target,
    }


def get_company_news(ticker: str) -> list[dict]:
    try:
        to_date = datetime.today().strftime("%Y-%m-%d")
        from_date = (datetime.today() - timedelta(days=30)).strftime("%Y-%m-%d")
        news = _get_client().company_news(ticker.upper(), _from=from_date, to=to_date)
        return [
            {
                "headline": n.get("headline", ""),
                "source": n.get("source", ""),
                "url": n.get("url", ""),
                "datetime": n.get("datetime", 0),
                "summary": (n.get("summary") or "")[:400],
                "image": n.get("image", ""),
            }
            for n in (news or [])[:20]
        ]
    except Exception:
        return []
