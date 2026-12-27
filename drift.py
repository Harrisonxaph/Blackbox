"""Case 011. Deterministic wave observations and delayed inspections."""
import json
from pathlib import Path


def simulate(rough, unsafe):
    """Repeat five-reading blocks. Input 1 means rough, label 1 means unsafe."""
    if rough not in (5, 15) or unsafe not in (2, 4):
        raise ValueError("Unknown control")
    return [[0, 0] for _ in range(20 - rough)] + [
        [1, int(i % 5 < unsafe)] for i in range(rough)
    ]


def inspect(rows):
    if not rows:
        raise ValueError("No inputs")
    known = correct = rough = hits = 0
    for wave, label in rows:
        if type(wave) is not int or wave not in (0, 1):
            raise ValueError("Invalid wave")
        rough += wave
        if label is None:
            continue
        if type(label) is not int or label not in (0, 1):
            raise ValueError("Invalid label")
        known += 1
        correct += wave == label
        hits += wave * label
    total = len(rows)
    accuracy = correct / known if known else None
    return dict(total=total, rough=rough, hits=hits, known=known, correct=correct,
                accuracy=accuracy, broken=correct / total if total else None)


def generate():
    scenarios = [simulate(n, k) for n, k in [(5, 4), (15, 4), (5, 2), (15, 2)]]
    week3 = scenarios[3]
    partial = [[x, y if i < 10 else None] for i, (x, y) in enumerate(week3)]
    waiting = [[x, None] for x, _ in scenarios[1]]
    rows = scenarios + [partial, waiting]
    return dict(rows=rows, controls=[inspect(r) for r in rows])


if __name__ == "__main__":
    Path("public/drift.json").write_text(json.dumps(generate()) + "\n")
