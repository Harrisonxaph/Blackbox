"""Generate trusted Python controls and counts for the rover case."""
import json
from pathlib import Path

SCORES = [10, 33, 40, 47, 55, 60, 67, 80, 87, 93]
HAZARDS = [False, True, False, False, False, True, False, True, True, True]


def brake(score, threshold):
    return score >= threshold


def count(scores, hazards, threshold, repaired):
    if not scores or len(scores) != len(hazards):
        raise ValueError("Provide one observation for each score.")
    if any(type(x) is not int or not 0 <= x <= 100 for x in [*scores, threshold]):
        raise ValueError("Expected whole points from 0 to 100.")
    if any(type(x) is not bool for x in hazards):
        raise ValueError("Expected Boolean observations.")
    fp = 0
    fn = 0
    for i in range(len(scores)):
        stop = brake(scores[i], threshold) if repaired else scores[i] > threshold
        if stop and not hazards[i]:
            fp += 1
        if not stop and hazards[i]:
            fn += 1
    rate = (fp + fn) / len(scores)
    return dict(fp=fp, fn=fn, rate=rate, cost=fp + 3 * fn)


if __name__ == "__main__":
    runs = [dict(threshold=t, repaired=r, **count(SCORES, HAZARDS, t, r))
            for t, r in [(60, False), (40, True), (60, True), (80, True)]]
    controls = [[x, t, brake(x, t)] for t in (1, 52, 99) for x in (t-1, t, t+1)]
    Path("public/rover.json").write_text(json.dumps(dict(
        scores=SCORES, hazards=HAZARDS, runs=runs, controls=controls)))
