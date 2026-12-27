import json
import unittest
from pathlib import Path
from minority import build, metrics, recall, reported


class MinorityTests(unittest.TestCase):
    def test_artifact(self):
        self.assertEqual(json.loads(Path("public/minority.json").read_text()), build())

    def test_function(self):
        self.assertEqual(reported(1, 0, 1), 1.0)
        self.assertEqual(recall(1, 0, 1), 0.5)
        self.assertEqual(recall(0, 0, 2), 0.0)
        self.assertIsNone(recall(0, 3, 0))

    def test_no_alerts(self):
        m = metrics([0, 1], [0, 0])
        self.assertIsNone(m['precision'])
        self.assertEqual(m['f1'], 0)
        self.assertIsNone(metrics([0], [0])['f1'])

    def test_invalid(self):
        for a, p in [([], []), ([0], []), ([True], [0]), ([0], [2])]:
            with self.assertRaises(ValueError):
                metrics(a, p)
