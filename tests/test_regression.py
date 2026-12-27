import importlib.util
import json
from pathlib import Path
import unittest

if importlib.util.find_spec("pytest"):
    import regression as lab


@unittest.skipUnless(importlib.util.find_spec("pytest"), "pytest needed for M13")
class RegressionTests(unittest.TestCase):
    def test_artifact(self):
        actual = lab.generate()
        expected = json.loads(Path("public/regression.json").read_text())
        for data in (actual, expected):
            data.pop("pytest")
        self.assertEqual(actual, expected)
        self.assertEqual([r["exit"] for r in actual["builds"]], [0, 1, 0])

    def test_scores(self):
        scores = [lab.evaluate(op, lab.SCORES, lab.LABELS)
                  for _, _, op in lab.RELEASES]
        self.assertEqual(scores[0], scores[2])
        self.assertEqual(scores[0]["percent"]-scores[1]["percent"], lab.TOLERANCE)
        self.assertEqual(scores[1]["correct"], 8)

    def test_edges(self):
        self.assertEqual(lab.evaluate(">", [69, 70, 71], [0, 1, 1])["guesses"], [0, 0, 1])
        self.assertEqual(lab.evaluate(">=", [69, 70, 71], [0, 1, 1])["guesses"], [0, 1, 1])

    def test_invalid(self):
        for scores, labels in [([], []), ([70], []), ([70], [2]), ([True], [1]),
                               ([101], [1]), ([-1], [0]), ([70], [False])]:
            with self.assertRaises(ValueError):
                lab.evaluate(">", scores, labels)
