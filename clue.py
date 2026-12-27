"""Generate Case 009 recordings. Only the practice laps enter fit."""
import json
from pathlib import Path

import numpy as np
from sklearn.inspection import permutation_importance
from sklearn.tree import DecisionTreeClassifier

SEED = 73
COLUMNS = ["beacon", "low_grip"]
FEATURES = [COLUMNS, ["beacon"], ["low_grip"]]


def laps(n, errors):
    """Balanced wet/dry schedule. Sensor errors vary between panels."""
    wet = np.arange(n) % 2
    sensor = wet.copy()
    sensor[errors] ^= 1
    return np.column_stack((wet, sensor)), wet.copy()


def validate(x, y):
    if (x.shape != (len(y), 2) or not len(y) or y.ndim != 1
            or not np.isin(x, [0, 1]).all() or not np.isin(y, [0, 1]).all()):
        raise ValueError("Supply two binary readings and one skid label per lap.")


def generate():
    train, labels = laps(20, [1, 4, 12, 17])
    valid, actual = laps(10, [2, 7])
    swap = valid.copy()
    swap[:, 0] = 1 - swap[:, 0]
    for x, y in [(train, labels), (valid, actual), (swap, actual)]:
        validate(x, y)
    models = []
    for features in FEATURES:
        cols = [COLUMNS.index(name) for name in features]
        tree = DecisionTreeClassifier(max_depth=1, random_state=SEED)
        tree.fit(train[:, cols], labels)
        predictions = [tree.predict(x[:, cols]).tolist() for x in (valid, swap)]
        models.append(dict(features=features, split=features[tree.tree_.feature[0]],
                           predictions=predictions))
        if features == COLUMNS:
            # Record actual arrays supplied to the scorer, in serial call order.
            calls = []

            def capture(model, x, y):
                calls.append(x.tolist())
                return model.score(x, y)

            result = permutation_importance(tree, valid, actual, scoring=capture,
                                            n_repeats=5, random_state=SEED, n_jobs=1)
            shuffles = [calls[1:6], calls[6:]]
            drops = np.rint(result.importances * 100).astype(int).tolist()
    return dict(seed=SEED, training=train.tolist(), labels=labels.tolist(),
                valid=valid.tolist(), actual=actual.tolist(), swap=swap.tolist(),
                models=models, shuffles=shuffles, drops=drops)


if __name__ == "__main__":
    Path("public/clue.json").write_text(json.dumps(generate()) + "\n")
