"""Case 007. Only the marked audit deliberately includes leaked information."""
import json
from pathlib import Path

import pandas as pd


def evidence():
    rows = []
    def add(robot, day, heat, later, fault):
        rows.append(dict(robot=f"R{robot:02}", day=day, heat=heat, later=later,
                         ticket=10 * fault, fault=fault))

    for day, (heat, later, fault) in enumerate([
        (2, 1, 0), (3, 4, 0), (4, 3, 0), (5, 6, 1),
        (6, 4, 0), (7, 9, 1), (9, 10, 1), (12, 12, 1)
    ], start=1):
        add(day, day, heat, later, fault)
    add(11, 7, 8, 8, 1)  # previous visit by a validation robot
    add(9, 9, 5, 2, 0)   # exact copy of a validation observation
    add(13, 13, 15, 14, 1)  # collected after the evaluation period
    archive = pd.DataFrame(rows)
    rows.clear()
    add(9, 9, 5, 2, 0)
    add(10, 10, 7, 8, 1)
    add(11, 11, 10, 7, 0)
    add(12, 12, 14, 11, 1)
    return archive, pd.DataFrame(rows)


def partition(archive, valid):
    if archive.empty or valid.empty:
        raise ValueError("Both partitions must contain rows")
    early = archive[archive["day"] < valid["day"].min()]
    seen = early["robot"].isin(valid["robot"])
    eligible = early[~seen]
    if eligible.empty:
        raise ValueError("No eligible training observations")
    assert eligible["day"].max() < valid["day"].min()
    assert not eligible["robot"].isin(valid["robot"]).any()
    return early, eligible


def audit(archive, valid, split, feature, scope):
    """Educational leakage experiment. Only eligible/heat/train is deployable in time."""
    early, eligible = partition(archive, valid)
    train = {"archive": archive, "early": early, "eligible": eligible}[split]
    data = pd.concat([train, valid])
    fit = {"train": train, "data": data}[scope]
    centre = fit[feature].mean()
    signal = valid[feature] - centre
    predicted = signal >= 0
    correct = predicted == valid["fault"]
    return dict(split=split, feature=feature, scope=scope, centre=float(centre),
                hits=int(correct.sum()), predictions=predicted.astype(int).tolist(),
                training=len(train), fit=len(fit))


def build():
    archive, valid = evidence()
    data = pd.concat([archive, valid], ignore_index=True)
    mask = data.duplicated(keep=False)
    runs = [audit(archive, valid, split, feature, scope)
            for split in ("archive", "early", "eligible")
            for feature in ("ticket", "later", "heat")
            for scope in ("data", "train")]
    changed = valid.copy()
    changed.loc[0, "heat"] = 65
    return dict(archive=archive.to_dict("records"), valid=valid.to_dict("records"),
                duplicates=mask[mask].index.tolist(), runs=runs,
                shifted=audit(archive, changed, "eligible", "heat", "train"))


if __name__ == "__main__":
    Path("public/genius.json").write_text(json.dumps(build(), allow_nan=False))
