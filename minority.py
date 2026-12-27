"""Generate deterministic M4 evidence. No learner code runs here."""
import json
from pathlib import Path


def recall(tp, fp, fn):
    total = tp + fn
    if total == 0:
        return None
    return tp / total


def reported(tp, fp, fn):
    total = tp + fp
    if total == 0:
        return None
    return tp / total


def metrics(actual, predicted):
    if not actual or len(actual) != len(predicted):
        raise ValueError("Provide nonempty paired lists.")
    if any(type(x) is not int or x not in (0, 1) for x in actual + predicted):
        raise ValueError("Expected binary integers.")
    pairs = list(zip(actual, predicted))
    tn, fp, fn, tp = [pairs.count(pair) for pair in [(0, 0), (0, 1), (1, 0), (1, 1)]]
    divisor = 2 * tp + fp + fn
    return dict(tp=tp, fp=fp, fn=fn, tn=tn, accuracy=(tp + tn) / len(actual),
                precision=tp / (tp + fp) if tp + fp else None,
                recall=recall(tp, fp, fn), f1=2 * tp / divisor if divisor else None)


def labels(*sectors):
    return [int(i in sectors) for i in range(1, 21)]


def build():
    actual = labels(6, 17)
    cases = []
    for name, predicted in [('Quiet', labels()), ('Scout', labels(6)),
                            ('Sweep', labels(3, 6, 9, 15, 17))]:
        result = metrics(actual, predicted)
        cases.append(dict(name=name, predicted=predicted, metrics=result,
                          reported=reported(result['tp'], result['fp'], result['fn'])))
    controls = []
    for tp, fp, fn in [(3, 2, 1), (0, 0, 2), (0, 2, 0), (0, 0, 0), (4, 0, 0), (1, 4, 3)]:
        controls.append(dict(tp=tp, fp=fp, fn=fn, expected=recall(tp, fp, fn)))
    return dict(actual=actual, cases=cases, controls=controls)


def cross_check():
    """Optional independent development check with scikit-learn >= 1.3."""
    from math import isclose, isnan
    from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
    from itertools import product

    fixture = build()
    pairs = list(product(product([0, 1], repeat=3), repeat=2))
    pairs.extend((fixture['actual'], run['predicted']) for run in fixture['cases'])
    for a, b in pairs:
        result = metrics(a, b)
        assert result["accuracy"] == accuracy_score(a, b)
        for key, measure in [('precision', precision_score), ('recall', recall_score),
                             ('f1', f1_score)]:
            library = measure(a, b, zero_division=float('nan'))
            assert (isnan(library) if result[key] is None else isclose(library, result[key]))


if __name__ == "__main__":
    Path("public/minority.json").write_text(json.dumps(build(), allow_nan=False))
