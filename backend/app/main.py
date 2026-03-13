from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import market, economic, stocks

app = FastAPI(title="Market Monitor API", version="1.0.0")

origins = [o.strip() for o in settings.allowed_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(market.router, prefix="/api/market", tags=["market"])
app.include_router(economic.router, prefix="/api/economic", tags=["economic"])
app.include_router(stocks.router, prefix="/api", tags=["stocks"])


@app.get("/health")
def health():
    return {"status": "ok"}
