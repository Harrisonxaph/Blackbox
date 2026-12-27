"""Case 013. Exact independent-feature SHAP for a fixed energy estimator."""
import json
from pathlib import Path

import numpy as np
import shap

BACKGROUNDS = [[[1, 0], [2, 1], [4, 1], [5, 2]], [[3, 2], [5, 2]]]
AUDIT = [[2, 2], [6, 1], [1, 1], [5, 1]]
WEIGHTS = np.array([2., 4.])


def matrix(rows):
    if not rows:
        raise ValueError("Supply at least one flight")
    for km, packs in rows:
        if type(km) is not int or type(packs) is not int or not (1 <= km <= 6 and 0 <= packs <= 2):
            raise ValueError("Expected 1–6 km and 0–2 packs")
    return np.array(rows, dtype=float)


def explain(background, flights):
    ref, x = matrix(background), matrix(flights)
    model = (WEIGHTS, 10.)
    explainer = shap.LinearExplainer(model, shap.maskers.Independent(ref))
    values = explainer(x)
    predictions = x @ WEIGHTS + 10
    np.testing.assert_allclose(values.base_values + values.values.sum(axis=1), predictions)
    return dict(base=float(values.base_values[0]), contributions=values.values.tolist(),
                outputs=predictions.tolist(), importance=np.abs(values.values).mean(axis=0).tolist())


def generate():
    return dict(version=shap.__version__, backgrounds=BACKGROUNDS, flights=AUDIT,
                audit=[explain(b, AUDIT) for b in BACKGROUNDS],
                trials=[explain(b, [[2, p] for p in range(3)]) for b in BACKGROUNDS])


if __name__ == "__main__":
    Path("public/attribution.json").write_text(json.dumps(generate(), allow_nan=False) + "\n")
