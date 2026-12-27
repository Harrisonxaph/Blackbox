"""Generate deterministic nested dictionary controls for Evidence Matrix."""
import json
from copy import deepcopy
from pathlib import Path


def tally(actual, predictions, swapped=False):
    if not actual or len(actual) != len(predictions):
        raise ValueError("Pair every observation with a prediction.")
    if any(type(x) is not int or x not in (0, 1) for x in actual + predictions):
        raise ValueError("Expected binary integers.")
    counts = {0: {0: 0, 1: 0}, 1: {0: 0, 1: 0}}
    history = []
    for i in range(len(actual)):
        truth = actual[i]
        guess = predictions[i]
        if swapped:
            counts[guess][truth] += 1
        else:
            counts[truth][guess] += 1
        history.append(deepcopy(counts))
    return history


def build():
    actual = [0, 1, 0, 1, 1, 0, 1, 0]
    predictions = [0, 0, 1, 1, 0, 0, 1, 0]
    controls = []
    for name, a, p in [
        ("Only noise", [0, 0], [1, 0]),
        ("Only signals", [1, 1, 1], [1, 0, 0]),
        ("Perfect", [0, 1], [0, 1]),
        ("No positive guesses", [1, 0], [0, 0]),
        ("Unknown label", [2], [1]),
        ("Unpaired", [1], [0, 1]),
        ("Empty", [], []),
    ]:
        try:
            expected = tally(a, p)[-1]
        except ValueError:
            expected = None
        controls.append(dict(name=name, actual=a, predictions=p, expected=expected))
    return dict(actual=actual, predictions=predictions, controls=controls,
                original=tally(actual, predictions, True), reference=tally(actual, predictions))


if __name__ == "__main__":
    Path("public/matrix.json").write_text(json.dumps(build()))
