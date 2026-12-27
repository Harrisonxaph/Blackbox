import json
from pathlib import Path
import unittest

from flare import evaluate, generate, groups


class FlareTests(unittest.TestCase):
    def test_recording_and_separate_panels(self):
        data = generate()
        self.assertEqual(data, json.loads(Path("public/flare.json").read_text()))
        self.assertEqual(len(data["panels"]["fit"]), 20)
        for name, pair in [("validation", (.195, .185)), ("test", (.165, .175))]:
            for result, expected in zip(data["controls"][name], pair, strict=True):
                self.assertAlmostEqual(result["brier"], expected)
        self.assertAlmostEqual(sum(data["controls"]["validation"][0]["signed"]), 0)

    def test_edges(self):
        rows = [(0, 0), (.25, 1), (.5, 0), (.75, 0), (1, 1)]
        self.assertEqual([x[0] for x in groups(rows)], [1, 1, 1, 2])
        self.assertEqual(groups(rows)[3], [2, .875, .5])
        self.assertEqual(groups(rows[:1])[1], [0, None, None])
        self.assertEqual(evaluate(rows, [None]*4), evaluate(rows))

    def test_reject_invalid(self):
        for rows in [[], [(0,)], [(1, 1, 1)], [(1, 2)], [(1, True)],
                     [(-.1, 1)], [(1.1, 0)], [(float("nan"), 0)], [(False, 1)]]:
            with self.assertRaises(ValueError):
                evaluate(rows)

    def test_pair(self):
        rows = generate()["panels"]["validation"]
        self.assertAlmostEqual(evaluate([rows[1], rows[10]])["brier"], .485)
