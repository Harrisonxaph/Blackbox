import json
import unittest
from pathlib import Path
from alarm import count, brake


class AlarmTests(unittest.TestCase):
    def test_artifact(self):
        data = json.loads(Path("public/rover.json").read_text())
        for run in data["runs"]:
            t, repaired = run.pop("threshold"), run.pop("repaired")
            self.assertEqual(count(data["scores"], data["hazards"], t, repaired), run)
        for x, t, expected in data["controls"]:
            self.assertEqual(brake(x, t), expected)

    def test_tie(self):
        self.assertEqual(count([60], [True], 60, False)["fn"], 1)
        self.assertEqual(count([60], [True], 60, True)["fn"], 0)

    def test_invalid(self):
        for x, y in [([], []), ([7], []), ([5], [2]), ([101], [True])]:
            with self.assertRaises(ValueError):
                count(x, y, 60, True)
