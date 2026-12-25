# Jersey Recognizer external evaluation dataset

This is an optional, local-only dataset workflow for AI Visual Search evaluation. It does not train or fine-tune CLIP.

## Source

- Code/research repository: https://github.com/TanvirRaihanKhan/Jersey_Recognizer
- Dataset link published by that repository: https://drive.google.com/drive/folders/1-2DMtIrf3HwaWjxGbklJH7OBimS-KvYT?usp=sharing
- The repository README says the images were collected through DuckDuckGo and manually cleaned for 20 European clubs.

**Image rights warning:** the repository's MIT License covers its code, not necessarily the images in the Drive folder. The source does not provide a separate image-dataset license. Keep the images local for evaluation, do not redistribute them, and do not commit them to this repository unless permission and licensing are confirmed.

## Prepare on Windows PowerShell

From the project root:

```powershell
cd ai-service
python -m pip install -r requirements-dataset.txt
python scripts/prepare_external_jersey_dataset.py --download
```

If automatic Google Drive download is blocked, download the folder in a browser and extract it under:

`ai-service/data/external/jersey-recognizer/source/`

Then run:

```powershell
python scripts/prepare_external_jersey_dataset.py
```

The tool discovers the folder containing the club subfolders, validates image readability, records dimensions and SHA-256 hashes, reports exact duplicates/corrupt/low-resolution files, and creates a deterministic balanced sample of up to 10 JPEGs per club (200 maximum).

## Output

- `prepared/manifest.csv`: per-image audit record.
- `prepared/audit-summary.json`: counts and provenance.
- `prepared/football-jerseys/<club>/`: normalized JPEG sample.

All downloaded source and generated image data under `ai-service/data/external/` are ignored by Git. Only scripts and documentation are versioned.

## How to interpret this dataset

The 20 club folders are **out-of-catalog jersey controls** for the current 12SPORT catalog. They are not positive same-product pairs and must not be counted as retrieval hits. Use them to measure whether the visual-search flow incorrectly returns in-catalog products for a different club's shirt. This source does not provide non-jersey negatives, nor does it establish season/home/away/third-kit labels. Do not infer those labels from club names.

The current fixture evaluator expects a separate fixture layout and JPEGs. This workflow intentionally produces an audited staging sample first; integrate it into the evaluator only after inspecting the manifest, sample images, class balance and licensing.
