"""Reproducible development fixtures for The Memoriser."""
import json
from pathlib import Path

SIZES = (16, 32, 64, 96)
MODELS = (0, 7, 1)


def generate(seed, prefix, size):
    def draw():
        nonlocal seed
        seed = (1664525 * seed + 1013904223) % 2**32
        return seed / 2**32

    rows = []
    for i in range(size):
        x = int(draw() * 1000000)
        goal = (x >= 500000) != (draw() < 0.17)
        rows.append(dict(id=f"{prefix}{i+1}", x=x, y=int(goal)))
    return rows


def predict(train, x, k):
    voters = sorted(train, key=lambda row: abs(row["x"] - x))[:k] if k else train
    return int(2 * sum(row['y'] for row in voters) > len(voters))


def hits(train, rows, k):
    return sum(predict(train, row['x'], k) == row['y'] for row in rows)


def select(training, validation, broken=False):
    best = 0
    history = []
    for i in range(1, len(training)):
        scores = training if broken else validation
        if scores[i] > scores[best]:
            best = i
        history.append(best)
    return history


def build():
    train = generate(705, 'T', 96)
    validation = generate(1705, 'V', 40)
    runs = []
    for n in SIZES:
        subset = train[:n]
        runs.append(dict(size=n, training=[hits(subset, subset, k) for k in MODELS],
                         validation=[hits(subset, validation, k) for k in MODELS]))
    controls = []
    for t, v in [(runs[-1]['training'], runs[-1]['validation']),
                 ([8, 10, 9], [9, 6, 8]), ([9, 6, 5], [2, 4, 8]),
                 ([1, 2, 3], [4, 4, 4]), ([5, 6, 7], [2, 5, 5])]:
        controls.append(dict(training=t, validation=v, original=select(t, v, True),
                             expected=select(t, v)))
    return dict(train=train, validation=validation, runs=runs, controls=controls)


def cross_check():
    """Optional independent verification of all development counts."""
    from sklearn.dummy import DummyClassifier
    from sklearn.neighbors import KNeighborsClassifier

    data = build()
    for run in data["runs"]:
        rows = data["train"][:run["size"]]
        models = [DummyClassifier(strategy="most_frequent"),
                  KNeighborsClassifier(7), KNeighborsClassifier(1)]
        for i, estimator in enumerate(models):
            estimator.fit([[r["x"]] for r in rows], [r["y"] for r in rows])
            for key, sample in [("training", rows), ("validation", data["validation"])]:
                guesses = estimator.predict([[r["x"]] for r in sample])
                count = sum(a == b["y"] for a, b in zip(guesses, sample))
                assert count == run[key][i]


if __name__ == "__main__":
    Path('public/memoriser.json').write_text(json.dumps(build()))
