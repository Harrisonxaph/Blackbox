"""Generate NumPy controls for the synthetic lander case."""
import json
from itertools import product
from pathlib import Path

import numpy as np


def numeric(values):
    # Reject Boolean readings before NumPy can coerce mixed rows to integers.
    if any(isinstance(v, (bool, np.bool_)) for v in np.asarray(values, dtype=object).flat):
        raise ValueError("Boolean readings are not measurements")
    result = np.asarray(values)
    if result.dtype.kind not in "iuf" or not np.isfinite(result).all():
        raise ValueError("Expected finite numbers")
    return result.astype(float)


def matrix(values):
    rows = numeric(values)
    if rows.ndim != 2 or rows.shape[1] != 2 or len(rows) == 0:
        raise ValueError("Expected a nonempty two-column matrix")
    return rows


def fit(values, target):
    rows = matrix(values)
    low = rows.min(axis=0)
    span = rows.max(axis=0) - low
    if np.any(span == 0):
        raise ValueError("Constant column. Cannot divide by zero.")
    y = numeric(target)
    if y.shape != (len(rows),):
        raise ValueError("One finite fuel reading per training row required")
    x = (rows - low) / span
    design = np.column_stack((np.ones(len(rows)), x))
    weights, _, rank, _ = np.linalg.lstsq(design, y, rcond=None)
    if rank != 3:
        raise ValueError("Independent features required")
    return dict(low=low.tolist(), span=span.tolist(), weights=weights.round(10).tolist())


def transform(rows, model):
    return (matrix(rows) - model["low"]) / model["span"]


def predict(rows, model):
    base, speed, height = model["weights"]
    return base + speed * rows[:, 0] + height * rows[:, 1]


def errors(predicted, actual):
    p, y = numeric(predicted), numeric(actual)
    if not p.size or p.ndim != 1 or p.shape != y.shape:
        raise ValueError("Expected aligned nonempty vectors")
    diff = p - y
    return dict(mae=float(np.abs(diff).mean()), mse=float((diff ** 2).mean()))


def build():
    training = [[0, 100], [20, 100], [0, 500], [20, 500], [10, 300]]
    fuel = [2, 6, 10, 14, 8]
    model = fit(training, fuel)
    packets = [[30000, 5], [20000, 10], [40000, 5], [50000, 20]]
    actual = [8, 5, 8, 15]
    controls = []
    for convert, reorder, scale in product([False, True], repeat=3):
        rows = matrix(packets)
        if convert:
            rows[:, 0] /= 100
        if reorder:
            rows = rows[:, ::-1]
        scaled = transform(rows, model) if scale else rows
        output = predict(scaled, model)
        controls.append(dict(convert=convert, reorder=reorder, scale=scale,
                             scaled=scaled.tolist(), output=output.tolist(),
                             **errors(output, actual)))
    return dict(training=training, fuel=fuel, model=model, packets=packets,
                actual=actual, controls=controls,
                outlier=errors(controls[-1]["output"], [8, 5, 8, 21]))


if __name__ == "__main__":
    Path("public/pipeline.json").write_text(json.dumps(build(), allow_nan=False))
