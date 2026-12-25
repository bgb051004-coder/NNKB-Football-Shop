
import torch
from PIL import Image, ImageOps

from app.core.clip_model import clip_manager


def prepare_image(image: Image.Image) -> Image.Image:
    """
    Turn phone photos upright and put transparent pictures on white.
    """
    image = ImageOps.exif_transpose(image)
    if image.has_transparency_data:
        image = image.convert("RGBA")
        background = Image.new("RGBA", image.size, "white")
        image = Image.alpha_composite(background, image)
    return image.convert("RGB")


def generate_image_embedding(image: Image.Image) -> list[float]:
    """
    Generate a normalized 512-dimensional image embedding using CLIP.
    """

    if not isinstance(image, Image.Image):
        raise ValueError("Input must be a PIL Image.")

    model = clip_manager.get_model()
    processor = clip_manager.get_processor()
    device = clip_manager.get_device()

    image = prepare_image(image)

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



def score_image_text_prompts(
    image: Image.Image,
    prompts: list[str],
) -> list[float]:
    """
    Compare an image embedding with CLIP text-prompt embeddings.
    Scores are cosine similarities, not calibrated probabilities.
    """
    if not isinstance(image, Image.Image):
        raise ValueError("Input must be a PIL Image.")
    if not prompts or not all(isinstance(prompt, str) and prompt.strip() for prompt in prompts):
        raise ValueError("At least one non-empty text prompt is required.")

    model = clip_manager.get_model()
    processor = clip_manager.get_processor()
    device = clip_manager.get_device()

    image_inputs = processor(images=prepare_image(image), return_tensors="pt")
    text_inputs = processor(
        text=prompts,
        return_tensors="pt",
        padding=True,
        truncation=True,
    )

    pixel_values = image_inputs["pixel_values"].to(device)
    input_ids = text_inputs["input_ids"].to(device)
    attention_mask = text_inputs["attention_mask"].to(device)

    with torch.inference_mode():
        # Use the same explicit vision projection path as
        # generate_image_embedding(). This is compatible with Transformers
        # versions where get_image_features() may return a model output object.
        vision_outputs = model.vision_model(pixel_values=pixel_values)
        image_features = model.visual_projection(vision_outputs.pooler_output)

        # Use the underlying text model and projection explicitly. This
        # avoids version-dependent return types from get_text_features().
        text_outputs = model.text_model(
            input_ids=input_ids,
            attention_mask=attention_mask,
        )
        text_features = model.text_projection(text_outputs.pooler_output)

        image_features = image_features / image_features.norm(dim=-1, keepdim=True)
        text_features = text_features / text_features.norm(dim=-1, keepdim=True)
        similarities = image_features @ text_features.T

    return similarities.squeeze(0).cpu().tolist()
