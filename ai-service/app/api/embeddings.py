
import hmac
import os
from io import BytesIO

from fastapi import APIRouter, File, Header, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from app.core.clip_model import MODEL_NAME
from app.services.embedding_service import generate_image_embedding

router = APIRouter()

MAX_IMAGE_SIZE = 10 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "PNG"}


@router.post("/image")
async def generate_embedding(
    image: UploadFile = File(...),
    service_key: str | None = Header(
        default=None,
        alias="X-Internal-Service-Key"
    )
):
    expected_key = os.getenv("INTERNAL_SERVICE_KEY")

    if not expected_key:
        raise HTTPException(
            status_code=503,
            detail="AI Service authentication is not configured."
        )

    if not service_key or not hmac.compare_digest(
        service_key,
        expected_key
    ):
        raise HTTPException(
            status_code=401,
            detail="Unauthorized."
        )

    contents = await image.read(MAX_IMAGE_SIZE + 1)

    if len(contents) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image exceeds the 10 MB limit."
        )

    try:
        with Image.open(BytesIO(contents)) as uploaded_image:
            if uploaded_image.format not in ALLOWED_FORMATS:
                raise HTTPException(
                    status_code=400,
                    detail="Only JPG, JPEG and PNG images are supported."
                )

            uploaded_image.load()
            image_data = uploaded_image.copy()

        embedding = generate_image_embedding(image_data)

        return {
            "embedding": embedding,
            "modelName": MODEL_NAME,
            "dimensions": len(embedding)
        }

    except UnidentifiedImageError:
        raise HTTPException(
            status_code=400,
            detail="Invalid image file."
        )
    except OSError:
        raise HTTPException(
            status_code=400,
            detail="Unable to process image."
        )
