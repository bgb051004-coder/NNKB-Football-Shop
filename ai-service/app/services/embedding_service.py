
import torch
from PIL import Image

from app.core.clip_model import clip_manager


def generate_image_embedding(image: Image.Image) -> list[float]:
    """
    Generate a normalized 512-dimensional image embedding using CLIP.
    """

    if not isinstance(image, Image.Image):
        raise ValueError("Input must be a PIL Image.")

    model = clip_manager.get_model()
    processor = clip_manager.get_processor()
    device = clip_manager.get_device()

    image = image.convert("RGB")

    inputs = processor(
        images=image,
        return_tensors="pt"
    )

    inputs = {
        key: value.to(device)
        for key, value in inputs.items()
    }

    with torch.inference_mode():
        vision_outputs = model.vision_model(
            pixel_values=inputs["pixel_values"]
        )

        pooled_output = vision_outputs.pooler_output

        image_features = model.visual_projection(pooled_output)

        image_features = image_features / image_features.norm(
            dim=-1,
            keepdim=True
        )

    embedding = image_features.squeeze(0).cpu().tolist()

    return embedding
