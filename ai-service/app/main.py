from pathlib import Path

from dotenv import load_dotenv

AI_SERVICE_ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(AI_SERVICE_ENV_PATH)

from fastapi import FastAPI

from app.api.health import router as health_router
from app.api.embeddings import router as embeddings_router

app = FastAPI(
    title="NNKB AI Service",
    description="AI service for NNKB Football Shop",
    version="1.0.0"
)

app.include_router(health_router, prefix="/api")
app.include_router(
    embeddings_router,
    prefix="/internal/v1/embeddings",
    tags=["Embeddings"]
)
