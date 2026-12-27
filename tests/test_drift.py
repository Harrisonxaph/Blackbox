import json
from pathlib import Path
import unittest

from drift import generate, inspect, simulate


class DriftTests(unittest.TestCase):
    def test_artifact(self):
        data = generate()
        self.assertEqual(data, json.loads(Path("public/drift.json").read_text()))
        self.assertEqual([r["accuracy"] for r in data["controls"]],
                         [.95, .85, .85, .55, .7, None])

    def test_controls(self):
        for size in (5, 15):
            for risk in (2, 4):
                observations = simulate(size, risk)
                report = inspect(observations)
                self.assertEqual(report["rough"], size)
                self.assertEqual(report["hits"] / size, risk / 5)
                self.assertEqual(report["correct"], 20 - size + size * risk / 5)
                self.assertTrue(all(y == 0 for x, y in observations if x == 0))

    def test_arrival(self):
        data = generate()
        full, early, waiting = data["rows"][3:]
        self.assertEqual(early[:10], full[:10])
        self.assertEqual(early[10:], [[x, None] for x, _ in full[10:]])
        self.assertEqual(inspect(early)["broken"], .35)
        self.assertEqual(inspect(waiting)["broken"], 0)
        self.assertIsNone(inspect(waiting)["accuracy"])
        self.assertEqual(inspect([[1, 0], [1, None]])["accuracy"], 0)

    def test_invalid(self):
        for rows in [[], [[0]], [[0, 0, 1]], [[True, 1]], [[1, False]],
                     [[0, -1]], [[2, None]], [[None, None]]]:
            with self.assertRaises(ValueError):
                inspect(rows)
        with self.assertRaises(ValueError):
            simulate(10, 4)
