
import torch
from transformers import CLIPModel, CLIPProcessor

MODEL_NAME = "openai/clip-vit-base-patch32"


class CLIPModelManager:
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"

        self.model = CLIPModel.from_pretrained(MODEL_NAME)
        self.processor = CLIPProcessor.from_pretrained(MODEL_NAME)

        self.model.to(self.device)
        self.model.eval()

        print(f"CLIP model loaded successfully on {self.device}")

    def get_model(self):
        return self.model

    def get_processor(self):
        return self.processor

    def get_device(self):
        return self.device


clip_manager = CLIPModelManager()
