"""Deterministic CPython controls for the two M14 transfer incidents."""
import json
from pathlib import Path


def landing(mm, scale, inclusive):
    if type(mm) is not int or mm < 0:
        raise ValueError("Expected whole nonnegative millimetres")
    height = mm / scale
    warn = height >= 30 if inclusive else height > 30
    return [height, warn]


def arena(errors, magnitude, labelled):
    if not errors or any(e is not None and type(e) is not int for e in errors):
        raise ValueError("Expected signed errors or None")
    terms = [abs(e) if magnitude else e for e in errors if e is not None]
    divisor = len(terms) if labelled else len(errors)
    return [terms, sum(terms) / divisor if divisor else None]


def generate():
    snow = [280, 300, 450, 0, 299, 301, 3000]
    game = [[3, -3, None, 6], [None], [0], [-4], [2, -2], [None, -7, 1]]
    controls = {}
    for first in (0, 1):
        for second in (0, 1):
            controls[f"{first}{second}"] = dict(
                snow=[landing(x, 10 if first else 100, second) for x in snow],
                game=[arena(x, first, second) for x in game])
    return dict(snow=snow, game=game, controls=controls)


if __name__ == "__main__":
    Path("public/investigator.json").write_text(json.dumps(generate()) + "\n")
