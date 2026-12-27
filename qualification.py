"""Reproduce the two fixed synthetic flight manifests with CPython."""
import json
from pathlib import Path

VALIDATION = [(70, True), (85, False), (45, True), (91, True)]
FINAL = [(12, False), (69, True), (70, False), (72, True), (99, True), (0, False)]


def record(rows, repaired):
    if not rows:
        raise ValueError("Empty manifest")
    result = []
    for score, actual in rows:
        if type(score) is not int or not 0 <= score <= 100 or type(actual) is not bool:
            raise ValueError("Expected integer score and Boolean label")
        if repaired:
            alert = score >= 70
            hit = alert and actual
        else:
            alert = score > 70
            hit = alert or actual
        result.append([alert, hit])
    return result


def controls():
    return {key: dict(rows=rows, original=record(rows, False), fixed=record(rows, True))
            for key, rows in [('validation', VALIDATION), ('final', FINAL)]}


if __name__ == '__main__':
    Path('public/qualification.json').write_text(json.dumps(controls(), indent=2) + '\n')
