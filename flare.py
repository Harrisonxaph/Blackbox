"""Case 010. Deterministic synthetic event forecasts from a frozen source."""
import json
from pathlib import Path


def validate(rows):
    if not rows:
        raise ValueError("No forecasts")
    for p, y in rows:
        if type(p) not in (int, float) or not 0 <= p <= 1:
            raise ValueError("Probability outside [0, 1]")
        if type(y) is not int or y not in (0, 1):
            raise ValueError("Binary label required")


def groups(rows):
    validate(rows)
    bins = [[] for _ in range(4)]
    for p, y in rows:
        bins[min(int(p * 4), 3)].append((p, y))
    return [[len(b), sum(p for p, _ in b)/len(b), sum(y for _, y in b)/len(b)]
            if b else [0, None, None] for b in bins]


def evaluate(rows, mapping=None):
    validate(rows)
    if mapping is not None:
        adjusted = []
        for p, y in rows:
            rate = mapping[min(int(p * 4), 3)]
            adjusted.append((p if rate is None else rate, y))
        rows = adjusted
        validate(rows)
    signed, squared = [], []
    for p, y in rows:
        error = p - y
        signed.append(error)
        squared.append(error ** 2)
    return dict(bins=groups(rows), signed=signed, squared=squared,
                brier=sum(squared)/len(rows))


def generate():
    # Separate windows in time order. No random sampling or fitting on test.
    panels = {}
    for name, low, high in [
        ("fit", "1011110110", "1111011101"),
        ("validation", "0111011011", "0111110111"),
        ("test", "1100101101", "1111111011"),
    ]:
        panels[name] = [[p, int(y)] for p, bits in [(0.6, low), (0.9, high)] for y in bits]
    mapping = [b[2] for b in groups(panels["fit"])]
    controls = {name: [evaluate(rows), evaluate(rows, mapping)]
                for name, rows in panels.items() if name != "fit"}
    return dict(panels=panels, controls=controls)


if __name__ == "__main__":
    Path("public/flare.json").write_text(json.dumps(generate()) + "\n")
