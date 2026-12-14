
from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health_check():
    return {
        "success": True,
        "message": "NNKB AI Service is running!",
        "service": "ai-service",
        "status": "healthy"
    }
