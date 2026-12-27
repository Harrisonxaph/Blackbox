"""Generate Case 014 from fixed synthetic scores and real pytest runs."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import pytest

SCORES = [91, 70, 32, 69, 71, 84, 15, 50, 95, 64]
LABELS = [1, 1, 0, 0, 1, 1, 0, 1, 1, 0]
RELEASES = [("1.0", "policy-1", ">="), ("1.1", "policy-2", ">"),
            ("1.1.1", "policy-3", ">=")]
TOLERANCE = 10
TEST = """@pytest.fixture
def edge():
    return 70

def test_edge(edge):
    assert keep(edge) == True
"""


def evaluate(op, scores, labels):
    if not scores or len(scores) != len(labels) or op not in (">", ">="):
        raise ValueError("Invalid comparison data")
    if any(type(x) is not int or not 0 <= x <= 100 for x in scores):
        raise ValueError("Invalid score")
    if any(type(y) is not int or y not in (0, 1) for y in labels):
        raise ValueError("Invalid label")
    guesses = [int(x >= 70 if op == ">=" else x > 70) for x in scores]
    correct = sum(x == y for x, y in zip(guesses, labels))
    return dict(guesses=guesses, correct=correct, percent=100*correct/len(scores))


def run_test(op):
    if op not in (">", ">="):
        raise ValueError("Unsupported recorded policy")
    with tempfile.TemporaryDirectory() as folder:
        source = f"import pytest\n\ndef keep(score):\n    return score {op} 70\n\n" + TEST
        Path(folder, "test_edge.py").write_text(source)
        result = subprocess.run([sys.executable, "-m", "pytest", "-q", "--tb=short"],
                                cwd=folder, capture_output=True, text=True, check=False)
        if result.returncode not in (0, 1) or (result.returncode == 1 and
                "assert False == True" not in result.stdout):
            raise RuntimeError(result.stdout + result.stderr)
        return result.returncode


def generate():
    builds = []
    for version, settings, op in RELEASES:
        builds.append(dict(version=version, settings=settings, operator=op,
                           exit=run_test(op), **evaluate(op, SCORES, LABELS)))
    return dict(dataset="sky-01", model="pulse-4", threshold=70, tolerance=TOLERANCE,
                scores=SCORES, labels=LABELS, builds=builds, pytest=pytest.__version__)


if __name__ == "__main__":
    Path("public/regression.json").write_text(json.dumps(generate()) + "\n")
