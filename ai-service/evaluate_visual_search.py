import gc
import math
import os
import sys
from pathlib import Path
import csv
from collections import defaultdict

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"

SERVICE_DIRECTORY = Path(__file__).resolve().parent
FIXTURE_DIRECTORY = (
    SERVICE_DIRECTORY / "test" / "fixtures" / "visual-search"
)
EXTERNAL_DATASET_DIRECTORY = (
    SERVICE_DIRECTORY
    / "data"
    / "external"
    / "jersey-recognizer"
    / "prepared"
)
EXTERNAL_SAMPLE_DIRECTORY = EXTERNAL_DATASET_DIRECTORY / "football-jerseys"
EXTERNAL_MANIFEST = EXTERNAL_DATASET_DIRECTORY / "manifest.csv"
sys.path.insert(0, str(SERVICE_DIRECTORY))

import torch
from PIL import Image

from app.core.clip_model import MODEL_NAME, clip_manager
from app.services.embedding_service import generate_image_embedding, score_image_text_prompts

EXPECTED_MODEL_NAME = "openai/clip-vit-base-patch32"
EXPECTED_DIMENSIONS = 512
PRODUCTS = ("productA", "productB", "productC")
POSITIVE_PRODUCTS = ("productA", "productB")
PRODUCT_IMAGE_PATHS = {
    *(f"positive/{product}/{kind}.jpg" for product in PRODUCTS for kind in ("query", "reference")),
}


def discover_fixture_paths():
    """Discover new negative fixtures, falling back to the committed legacy folders."""
    out_of_catalog_directory = FIXTURE_DIRECTORY / "positive" / "out-of-catalog"
    not_jersey_directory = FIXTURE_DIRECTORY / "positive" / "not-jersey"

    out_of_catalog = sorted(
        path.relative_to(FIXTURE_DIRECTORY).as_posix()
        for path in out_of_catalog_directory.glob("*.jpg")
    )
    not_jersey = sorted(
        path.relative_to(FIXTURE_DIRECTORY).as_posix()
        for path in not_jersey_directory.glob("*.jpg")
    )

    # Keep the evaluator runnable with the fixtures already committed before
    # the extensible folders were introduced.
    if not out_of_catalog:
        out_of_catalog = sorted(
            path.relative_to(FIXTURE_DIRECTORY).as_posix()
            for path in (FIXTURE_DIRECTORY / "positive" / "hard-negative").glob("*.jpg")
        )
    if not not_jersey:
        not_jersey = sorted(
            path.relative_to(FIXTURE_DIRECTORY).as_posix()
            for path in (FIXTURE_DIRECTORY / "positive" / "unrelated").glob("*.jpg")
        )

    if not out_of_catalog:
        raise RuntimeError("No out-of-catalog or legacy hard-negative .jpg fixtures were found.")
    if not not_jersey:
        raise RuntimeError("No not-jersey or legacy unrelated .jpg fixtures were found.")

    return PRODUCT_IMAGE_PATHS | set(out_of_catalog) | set(not_jersey), out_of_catalog, not_jersey

def discover_external_sample_paths():
    """Load selected external jersey samples using the preparation manifest."""
    if not EXTERNAL_MANIFEST.is_file():
        raise FileNotFoundError(
            f"External dataset manifest not found: {EXTERNAL_MANIFEST}"
        )

    selected_samples = []
    class_counts = defaultdict(int)

    with EXTERNAL_MANIFEST.open(
        "r", encoding="utf-8-sig", newline=""
    ) as stream:
        reader = csv.DictReader(stream)

        for row in reader:
            if row["status"] != "valid" or row["selected"].lower() != "true":
                continue

            club = row["class"]
            class_counts[club] += 1

            filename = f"{club}_{class_counts[club]:03d}.jpg"
            image_path = EXTERNAL_SAMPLE_DIRECTORY / club / filename

            if not image_path.is_file():
                raise FileNotFoundError(
                    f"Selected sample missing: {image_path}"
                )

            selected_samples.append({
                "class": club,
                "path": image_path,
                "filename": filename,
            })

    if len(selected_samples) != 200:
        raise RuntimeError(
            f"Expected 200 selected external images, "
            f"found {len(selected_samples)}."
        )

    if len(class_counts) != 20:
        raise RuntimeError(
            f"Expected 20 external club classes, found {len(class_counts)}."
        )

    if any(count != 10 for count in class_counts.values()):
        raise RuntimeError(
            f"Expected 10 samples per club, got {dict(class_counts)}."
        )

    return selected_samples

def load_embedding(relative_path):
    image_path = FIXTURE_DIRECTORY / relative_path
    with Image.open(image_path) as image:
        if image.format != "JPEG":
            raise ValueError(f"{relative_path} is not a JPEG image.")
        image.load()
        embedding = generate_image_embedding(image)

    if (
        len(embedding) != EXPECTED_DIMENSIONS
        or not all(math.isfinite(value) for value in embedding)
    ):
        raise ValueError(f"{relative_path} returned an invalid embedding.")

    return embedding


def cosine_similarity(left, right):
    dot_product = sum(a * b for a, b in zip(left, right, strict=True))
    left_norm = math.sqrt(sum(value * value for value in left))
    right_norm = math.sqrt(sum(value * value for value in right))
    if left_norm == 0 or right_norm == 0:
        raise ValueError("Cannot calculate cosine similarity for a zero vector.")
    return dot_product / (left_norm * right_norm)


def build_comparisons(embeddings, out_of_catalog_paths, not_jersey_paths):
    rows = []

    for product in POSITIVE_PRODUCTS:
        rows.append(
            (
                f"positive/{product}/query.jpg",
                f"positive/{product}/reference.jpg",
                "same product",
            )
        )

    rows.append(
        (
            "positive/productC/query.jpg",
            "positive/productC/reference.jpg",
            "different product",
        )
    )

    for query_product in PRODUCTS:
        for reference_product in PRODUCTS:
            if query_product != reference_product:
                rows.append(
                    (
                        f"positive/{query_product}/query.jpg",
                        f"positive/{reference_product}/reference.jpg",
                        "different product",
                    )
                )

        for candidate_path in out_of_catalog_paths:
            rows.append(
                (
                    f"positive/{query_product}/query.jpg",
                    candidate_path,
                    "out-of-catalog",
                )
            )

        for candidate_path in not_jersey_paths:
            rows.append(
                (
                    f"positive/{query_product}/query.jpg",
                    candidate_path,
                    "not-jersey",
                )
            )

    return [
        (query, candidate, label, cosine_similarity(embeddings[query], embeddings[candidate]))
        for query, candidate, label in rows
    ]


def build_query_level_scores(embeddings, out_of_catalog_paths, not_jersey_paths):
    """Return each query's best CLIP similarity against the A/B target catalog."""
    # Only A/B are in the target catalog. Product C is deliberately an
    # out-of-catalog jersey control and must not be used as a reference.
    references = {
        product: embeddings[f"positive/{product}/reference.jpg"]
        for product in POSITIVE_PRODUCTS
    }
    queries = [
        (f"positive/{product}/query.jpg", "positive")
        for product in POSITIVE_PRODUCTS
    ]
    queries.append(("positive/productC/query.jpg", "out-of-catalog"))
    queries.extend((path, "out-of-catalog") for path in out_of_catalog_paths)
    queries.extend((path, "not-jersey") for path in not_jersey_paths)

    results = []
    for query_path, label in queries:
        similarities = {
            product: cosine_similarity(embeddings[query_path], reference)
            for product, reference in references.items()
        }
        best_product = max(similarities, key=similarities.get)
        results.append((query_path, label, similarities[best_product], best_product))
    return results


def report_query_rejection(scores):
    positive = [row for row in scores if row[1] == "positive"]
    negative = [row for row in scores if row[1] != "positive"]
    print("\nQuery-level maximum similarity against catalog references")
    print("Query | Label | Best catalog product | Maximum cosine")
    for query, label, score, product in scores:
        print(f"{query} | {label} | {product} | {score:.6f}")

    if not positive or not negative:
        print("Query-level rejection metrics unavailable.")
        return

    positive_minimum = min(row[2] for row in positive)
    negative_maximum = max(row[2] for row in negative)
    print(f"Positive-query minimum maximum-score: {positive_minimum:.6f}")
    print(f"Negative-query maximum maximum-score: {negative_maximum:.6f}")
    print("\nQuery-level absolute-threshold sweep")
    print("threshold | TP | FP | FN | TN | recall | false-positive-rate")
    for threshold in (0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80):
        tp = sum(row[2] >= threshold for row in positive)
        fn = len(positive) - tp
        fp = sum(row[2] >= threshold for row in negative)
        tn = len(negative) - fp
        print(
            f"{threshold:.2f} | {tp} | {fp} | {fn} | {tn} | "
            f"{tp / len(positive):.3f} | {fp / len(negative):.3f}"
        )

    if negative_maximum < positive_minimum:
        print(
            "Observed separation: yes. Diagnostic midpoint threshold="
            f"{(negative_maximum + positive_minimum) / 2:.6f}."
        )
    else:
        print(
            "Observed separation: no. A single absolute CLIP threshold cannot "
            "accept every positive and reject every negative in this fixture set."
        )
    print(
        "Diagnostic only: do not promote a threshold from this small fixture set "
        "without validating real customer photos and API-level color reranking."
    )


JERSEY_PROMPTS = (
    "a photograph of a soccer jersey",
    "a photograph of a football club shirt",
    "a close-up photo of a professional football kit top",
    "a person wearing a soccer team jersey",
    "the front of a football team's match shirt",
)
NON_JERSEY_PROMPTS = (
    "a landscape photograph",
    "a photograph of a pet animal",
    "a household object",
    "a person wearing an ordinary casual t-shirt",
    "a photograph of a car",
    "a photograph of food",
)


def evaluate_zero_shot_relevance(out_of_catalog_paths, not_jersey_paths):
    print("\nCLIP zero-shot image relevance diagnostics")
    print("Query | Label | Best jersey prompt score | Best non-jersey prompt score | Margin")
    rows = []
    labels = {
        **{f"positive/{product}/query.jpg": "positive" for product in POSITIVE_PRODUCTS},
        "positive/productC/query.jpg": "out-of-catalog",
        **{path: "out-of-catalog" for path in out_of_catalog_paths},
        **{path: "not-jersey" for path in not_jersey_paths},
    }

    for relative_path, label in labels.items():
        with Image.open(FIXTURE_DIRECTORY / relative_path) as image:
            jersey_scores = score_image_text_prompts(image, list(JERSEY_PROMPTS))
            non_jersey_scores = score_image_text_prompts(image, list(NON_JERSEY_PROMPTS))

        jersey_score = max(jersey_scores)
        non_jersey_score = max(non_jersey_scores)
        margin = jersey_score - non_jersey_score
        rows.append((relative_path, label, jersey_score, non_jersey_score, margin))
        print(
            f"{relative_path} | {label} | {jersey_score:.6f} | "
            f"{non_jersey_score:.6f} | {margin:.6f}"
        )

    positive = [row for row in rows if row[1] == "positive"]
    negative = [row for row in rows if row[1] != "positive"]
    if positive and negative:
        positive_minimum = min(row[4] for row in positive)
        negative_maximum = max(row[4] for row in negative)
        print(f"Positive minimum jersey-vs-other margin: {positive_minimum:.6f}")
        print(f"Negative maximum jersey-vs-other margin: {negative_maximum:.6f}")
        print("margin threshold | TP | FP | FN | TN")
        for threshold in (-0.10, 0.00, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30):
            tp = sum(row[4] >= threshold for row in positive)
            fn = len(positive) - tp
            fp = sum(row[4] >= threshold for row in negative)
            tn = len(negative) - fp
            print(f"{threshold:.2f} | {tp} | {fp} | {fn} | {tn}")

    print(
        "Zero-shot scores are cosine similarities, not probabilities. "
        "This diagnostic is intended to separate non-jersey images; "
        "an out-of-catalog football shirt is expected to pass this stage."
    )
    return rows


def describe_scores(label, rows):
    scores = [row[3] for row in rows if row[2] == label]
    if not scores:
        print(f"{label}: no comparisons")
        return
    print(
        f"{label}: count={len(scores)}, "
        f"min={min(scores):.6f}, max={max(scores):.6f}, "
        f"mean={sum(scores) / len(scores):.6f}"
    )

def evaluate_external_dataset(reference_embeddings):
    samples = discover_external_sample_paths()
    rows = []
    class_results = defaultdict(list)

    print("\nExternal football jersey dataset evaluation")
    print(f"External images: {len(samples)}")
    print("These images are out-of-catalog jersey controls.")

    for index, sample in enumerate(samples, start=1):
        image_path = sample["path"]

        with Image.open(image_path) as image:
            image.load()

            embedding = generate_image_embedding(image)
            jersey_scores = score_image_text_prompts(
                image, list(JERSEY_PROMPTS)
            )
            non_jersey_scores = score_image_text_prompts(
                image, list(NON_JERSEY_PROMPTS)
            )

        if (
            len(embedding) != EXPECTED_DIMENSIONS
            or not all(math.isfinite(value) for value in embedding)
        ):
            raise ValueError(f"Invalid embedding: {image_path}")

        similarities = {
            product: cosine_similarity(embedding, reference)
            for product, reference in reference_embeddings.items()
        }

        best_product = max(similarities, key=similarities.get)
        max_catalog_similarity = similarities[best_product]

        jersey_score = max(jersey_scores)
        non_jersey_score = max(non_jersey_scores)
        margin = jersey_score - non_jersey_score

        result = {
            "class": sample["class"],
            "filename": sample["filename"],
            "best_catalog_product": best_product,
            "max_catalog_similarity": max_catalog_similarity,
            "jersey_score": jersey_score,
            "non_jersey_score": non_jersey_score,
            "jersey_margin": margin,
        }

        rows.append(result)
        class_results[sample["class"]].append(result)

        if index % 20 == 0:
            print(f"Evaluated {index}/{len(samples)} images")

        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    print("\nExternal dataset summary by club")
    print("Club | Images | Mean catalog similarity | Max catalog similarity | Mean jersey margin")

    for club, club_rows in sorted(class_results.items()):
        similarities = [
            row["max_catalog_similarity"] for row in club_rows
        ]
        margins = [row["jersey_margin"] for row in club_rows]

        print(
            f"{club} | {len(club_rows)} | "
            f"{sum(similarities) / len(similarities):.6f} | "
            f"{max(similarities):.6f} | "
            f"{sum(margins) / len(margins):.6f}"
        )

    print("\nOut-of-catalog false acceptance diagnostic")
    print("threshold | accepted | rejected | false acceptance rate")

    for threshold in (
        0.20, 0.25, 0.30, 0.35, 0.40,
        0.45, 0.50, 0.55, 0.60, 0.65, 0.70,
    ):
        accepted = sum(
            row["max_catalog_similarity"] >= threshold
            for row in rows
        )
        rejected = len(rows) - accepted

        print(
            f"{threshold:.2f} | {accepted} | {rejected} | "
            f"{accepted / len(rows):.3f}"
        )

    report_path = EXTERNAL_DATASET_DIRECTORY / "external-evaluation.csv"

    with report_path.open(
        "w", encoding="utf-8-sig", newline=""
    ) as stream:
        writer = csv.DictWriter(
            stream,
            fieldnames=[
                "class",
                "filename",
                "best_catalog_product",
                "max_catalog_similarity",
                "jersey_score",
                "non_jersey_score",
                "jersey_margin",
            ],
        )
        writer.writeheader()
        writer.writerows(rows)

    print(f"\nExternal evaluation report: {report_path}")
    print(
        "Diagnostic only: these results do not establish production "
        "thresholds or evaluate the backend HSV reranking pipeline."
    )

    return rows

def main():
    if MODEL_NAME != EXPECTED_MODEL_NAME:
        raise RuntimeError(
            f"Unexpected model loaded: {MODEL_NAME}. "
            f"Expected {EXPECTED_MODEL_NAME}."
        )
    if not FIXTURE_DIRECTORY.is_dir():
        raise FileNotFoundError(f"Fixture directory not found: {FIXTURE_DIRECTORY}")

    expected_image_paths, out_of_catalog_paths, not_jersey_paths = discover_fixture_paths()
    actual_image_paths = {
        path.relative_to(FIXTURE_DIRECTORY).as_posix()
        for path in FIXTURE_DIRECTORY.rglob("*.jpg")
    }
    if actual_image_paths != expected_image_paths:
        missing = sorted(expected_image_paths - actual_image_paths)
        unexpected = sorted(actual_image_paths - expected_image_paths)
        raise RuntimeError(
            f"Fixture set mismatch. Missing={missing}; unexpected={unexpected}."
        )

    print(f"Model: {MODEL_NAME}")
    print(f"Device: {clip_manager.get_device()}")
    embeddings = {}
    for relative_path in sorted(expected_image_paths):
        print(f"Embedding {relative_path}")
        embeddings[relative_path] = load_embedding(relative_path)
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            
    reference_embeddings = {
    product: embeddings[f"positive/{product}/reference.jpg"]
    for product in POSITIVE_PRODUCTS
    }

    evaluate_external_dataset(reference_embeddings)        

    print(
        f"Discovered negative fixtures: {len(out_of_catalog_paths)} out-of-catalog, "
        f"{len(not_jersey_paths)} not-jersey"
    )
    rows = build_comparisons(embeddings, out_of_catalog_paths, not_jersey_paths)
    query_level_scores = build_query_level_scores(
        embeddings, out_of_catalog_paths, not_jersey_paths
    )
    evaluate_zero_shot_relevance(out_of_catalog_paths, not_jersey_paths)
    print(f"Total comparisons: {len(rows)}")
    report_query_rejection(query_level_scores)
    print("\nQuery image | Candidate image | Relation | Cosine similarity")
    for query, candidate, relation, score in rows:
        print(f"{query} | {candidate} | {relation} | {score:.6f}")

    print("\nSimilarity summary")
    describe_scores("same product", rows)
    describe_scores("different product", rows)
    describe_scores("out-of-catalog", rows)
    describe_scores("not-jersey", rows)

    positive_scores = [row[3] for row in rows if row[2] == "same product"]
    negative_rows = [row for row in rows if row[2] != "same product"]
    positive_minimum = min(positive_scores)
    negative_maximum = max(negative_rows, key=lambda row: row[3])
    print(f"Positive minimum: {positive_minimum:.6f}")
    print(
        f"Negative maximum: {negative_maximum[3]:.6f} "
        f"({negative_maximum[2]}: {negative_maximum[0]} vs {negative_maximum[1]})"
    )
    print(
        "Observed overlap: "
        + ("yes" if negative_maximum[3] >= positive_minimum else "no")
    )
    print("\nThreshold sweep (diagnostic only; no threshold is selected)")
    print("threshold | TP | FP | FN | TN | precision | recall | false-positive-rate")
    same_rows = [row for row in rows if row[2] == "same product"]
    negative_rows = [row for row in rows if row[2] != "same product"]
    for threshold in (0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80):
        true_positive = sum(row[3] >= threshold for row in same_rows)
        false_negative = len(same_rows) - true_positive
        false_positive = sum(row[3] >= threshold for row in negative_rows)
        true_negative = len(negative_rows) - false_positive
        precision = true_positive / (true_positive + false_positive) if true_positive + false_positive else 0.0
        recall = true_positive / len(same_rows) if same_rows else 0.0
        false_positive_rate = false_positive / len(negative_rows) if negative_rows else 0.0
        print(
            f"{threshold:.2f} | {true_positive} | {false_positive} | "
            f"{false_negative} | {true_negative} | {precision:.3f} | "
            f"{recall:.3f} | {false_positive_rate:.3f}"
        )
    print("Threshold sweep is descriptive only; fixture count is too small to approve a production threshold.")


if __name__ == "__main__":
    main()
