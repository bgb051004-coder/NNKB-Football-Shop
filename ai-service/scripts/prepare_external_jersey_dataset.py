#!/usr/bin/env python3
"""Download and audit the Jersey Recognizer image dataset for local AI evaluation.

The downloaded images are kept out of Git. This utility creates a deterministic,
balanced JPEG sample and a CSV/JSON audit report; it does not train a model.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1-2DMtIrf3HwaWjxGbklJH7OBimS-KvYT?usp=sharing"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff", ".gif"}
MIN_SIDE = 128
DEFAULT_PER_CLASS = 10


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download_folder(destination: Path) -> None:
    try:
        import gdown
    except ImportError as error:
        raise SystemExit(
            "Missing optional downloader. Install it with: "
            "python -m pip install -r requirements-dataset.txt"
        ) from error

    destination.mkdir(parents=True, exist_ok=True)
    print(f"Downloading public Google Drive folder into: {destination}")
    print(
        "Using gdown folder download with resume enabled and up to 3 retries "
        "for transient transfer failures."
    )
    try:
        result = gdown.download_folder(
            url=DRIVE_FOLDER_URL,
            output=str(destination),
            quiet=False,
            use_cookies=False,
            remaining_ok=True,
            resume=True,
            retries=3,
        )
    except gdown.exceptions.DownloadError as error:
        # gdown >=6.2 continues with other files after an individual download
        # fails, then raises one aggregated error. Keep the successful files
        # and let the audit step report the dataset that is actually available.
        print(
            "\\nWARNING: Some Google Drive files could not be downloaded. "
            "Successful files were kept; continuing with local dataset audit."
        )
        print(f"Download details: {error}")
        return

    if not result:
        raise SystemExit(
            "Google Drive did not return downloadable files. Check folder sharing "
            "permissions and retry with the browser download if needed."
        )


def image_files(directory: Path) -> list[Path]:
    return sorted(
        path for path in directory.rglob("*")
        if path.is_file() and path.suffix.lower() in IMAGE_EXTENSIONS
    )


def discover_class_root(source: Path) -> Path:
    candidates = [source, *(path for path in source.rglob("*") if path.is_dir())]
    scored = []
    for candidate in candidates:
        class_dirs = [
            child for child in candidate.iterdir()
            if child.is_dir() and image_files(child)
        ] if candidate.exists() else []
        if len(class_dirs) >= 2:
            scored.append((len(class_dirs), candidate))
    if not scored:
        raise SystemExit(
            f"Could not find class folders under {source}. "
            "Pass the extracted folder containing one subfolder per club with --input-dir."
        )
    return max(scored, key=lambda item: (item[0], -len(item[1].parts)))[1]


def audit_and_prepare(source: Path, output: Path, per_class: int) -> dict:
    class_root = discover_class_root(source)
    classes = sorted(path for path in class_root.iterdir() if path.is_dir() and image_files(path))
    if not classes:
        raise SystemExit(f"No class folders found in {class_root}")

    output.mkdir(parents=True, exist_ok=True)
    sample_root = output / "football-jerseys"
    sample_root.mkdir(parents=True, exist_ok=True)

    seen_hashes: dict[str, str] = {}
    records: list[dict] = []
    selected_by_class: Counter[str] = Counter()
    class_counts: Counter[str] = Counter()
    selected_total = 0

    for class_dir in classes:
        label = class_dir.name.strip().replace(" ", "_")
        files = image_files(class_dir)
        class_counts[label] = len(files)
        selected_index = 0

        for path in files:
            relative = path.relative_to(class_root).as_posix()
            record = {
                "class": label,
                "source_path": relative,
                "width": "",
                "height": "",
                "bytes": path.stat().st_size,
                "sha256": "",
                "status": "valid",
                "duplicate_of": "",
                "selected": False,
            }
            try:
                digest = sha256_file(path)
                record["sha256"] = digest
                if digest in seen_hashes:
                    record["status"] = "duplicate_exact"
                    record["duplicate_of"] = seen_hashes[digest]
                    records.append(record)
                    continue

                with Image.open(path) as opened:
                    image = ImageOps.exif_transpose(opened)
                    image.load()
                    width, height = image.size
                    record["width"] = width
                    record["height"] = height
                    if width < MIN_SIDE or height < MIN_SIDE:
                        record["status"] = "low_resolution"
                    seen_hashes[digest] = relative

                    if record["status"] == "valid" and selected_index < per_class:
                        selected_index += 1
                        class_output = sample_root / label
                        class_output.mkdir(parents=True, exist_ok=True)
                        target = class_output / f"{label}_{selected_index:03d}.jpg"
                        rgb = image.convert("RGB")
                        rgb.save(target, format="JPEG", quality=95, optimize=True)
                        record["selected"] = True
                        selected_by_class[label] += 1
                        selected_total += 1
            except (UnidentifiedImageError, OSError, ValueError) as error:
                record["status"] = f"corrupt:{type(error).__name__}"
            records.append(record)

    manifest_path = output / "manifest.csv"
    fieldnames = [
        "class", "source_path", "width", "height", "bytes",
        "sha256", "status", "duplicate_of", "selected",
    ]
    with manifest_path.open("w", newline="", encoding="utf-8-sig") as stream:
        writer = csv.DictWriter(stream, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(records)

    status_counts = Counter(row["status"] for row in records)
    summary = {
        "source_repository": "https://github.com/TanvirRaihanKhan/Jersey_Recognizer",
        "source_drive_folder": DRIVE_FOLDER_URL,
        "class_root": str(class_root),
        "classes": len(classes),
        "source_images": len(records),
        "status_counts": dict(status_counts),
        "images_per_class": dict(class_counts),
        "selected_per_class": dict(selected_by_class),
        "selected_total": selected_total,
        "sample_directory": str(sample_root),
        "manifest": str(manifest_path),
        "minimum_side_pixels": MIN_SIDE,
        "selection_rule": f"first {per_class} valid, non-duplicate images per class in sorted path order",
        "notes": [
            "All club classes are out-of-catalog football-jersey controls, not same-product positives.",
            "The Drive dataset has no documented image-specific license in the source repository.",
            "Do not redistribute the source images or commit them to Git without permission.",
            "This sample is for local evaluation only; inspect class balance and samples before drawing conclusions.",
        ],
    }
    summary_path = output / "audit-summary.json"
    summary_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

    print("\nDataset audit summary")
    print(f"Class root: {class_root}")
    print(f"Classes: {len(classes)}")
    print(f"Source images: {len(records)}")
    for status, count in sorted(status_counts.items()):
        print(f"{status}: {count}")
    print(f"Selected sample: {selected_total} images ({per_class} max per class)")
    print(f"Manifest: {manifest_path}")
    print(f"Summary: {summary_path}")
    print(f"Sample: {sample_root}")
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", help="Download the linked public Drive folder first.")
    parser.add_argument(
        "--input-dir",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "data" / "external" / "jersey-recognizer" / "source",
        help="Extracted source folder (defaults to the local ignored dataset directory).",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "data" / "external" / "jersey-recognizer" / "prepared",
        help="Directory for manifest, report and balanced JPEG sample.",
    )
    parser.add_argument("--per-class", type=int, default=DEFAULT_PER_CLASS)
    args = parser.parse_args()

    if args.per_class < 1:
        parser.error("--per-class must be at least 1")
    if args.download:
        download_folder(args.input_dir)
    if not args.input_dir.exists():
        raise SystemExit(
            f"Dataset folder not found: {args.input_dir}. Run with --download "
            "or download/extract the Google Drive folder into this directory."
        )
    audit_and_prepare(args.input_dir, args.output_dir, args.per_class)


if __name__ == "__main__":
    main()
