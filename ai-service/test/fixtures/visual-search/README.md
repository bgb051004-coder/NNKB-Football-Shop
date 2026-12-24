# Visual Search Evaluation Fixtures

The current fixture directory layout predates the negative-query evaluation. The directory names are therefore historical and **must not be interpreted as labels**.

| File path | Evaluation label | Meaning |
|---|---|---|
| `positive/productA/query.jpg` | Positive | Query whose matching catalog reference is product A |
| `positive/productB/query.jpg` | Positive | Query whose matching catalog reference is product B |
| `positive/productA/reference.jpg`, `positive/productB/reference.jpg`, `positive/productC/reference.jpg` | Catalog references | Reference image for a control product; product C is deliberately excluded from the A/B target catalog |
| `positive/productC/query.jpg` | Hard-negative | A jersey query that is not a positive match for the A/B target set |
| `positive/hard-negative/negative_01.jpg` through `negative_04.jpg` | Hard-negative | Jerseys absent from the target catalog |
| `positive/unrelated/unrelated_01.jpg` | Unrelated | Non-jersey image that should not match the catalog |

Run from `ai-service` with the project's Python virtual environment and cached CLIP model:

```powershell
python evaluate_visual_search.py
```

The evaluator reports pairwise similarity diagnostics and query-level maximum similarity against the catalog references. The latter is the relevant signal for an absolute rejection threshold: each uploaded query is scored by its single best catalog match.

The fixture set is intentionally small (2 positive queries, 5 hard-negative queries including product C, and 1 unrelated query). Any threshold printed by the evaluator is diagnostic only. Do not promote it to production until it is checked against more real customer photos, including multiple valid jerseys, lighting conditions, angles, and unrelated image types.


## Zero-shot jersey relevance diagnostics

`python evaluate_visual_search.py` also compares each fixture image against two prompt groups using the same loaded CLIP model: football-jersey descriptions and non-jersey descriptions. It reports the maximum cosine similarity for each group and their margin. These values are not probabilities and are not used by the production API. The diagnostic is intended to test whether unrelated images can be separated from football shirts. An out-of-catalog football shirt is expected to score as a jersey and must still be rejected, if appropriate, by catalog matching.


The evaluator also supports optional `positive/out-of-catalog/*.jpg` and `positive/not-jersey/*.jpg` folders. If either folder is absent or empty, it falls back to the committed `positive/hard-negative/*.jpg` and `positive/unrelated/*.jpg` fixtures respectively, so the baseline repository fixture set remains runnable.
