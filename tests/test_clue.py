import importlib.util
import json
from pathlib import Path
import unittest

if importlib.util.find_spec("sklearn"):
    import numpy as np
    from clue import generate, validate


@unittest.skipUnless(importlib.util.find_spec("sklearn"), "scikit-learn needed for M8")
class ClueTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = generate()

    def test_recording(self):
        self.assertEqual(self.data, json.loads(Path("public/clue.json").read_text()))
        self.assertEqual(self.data["drops"], [[60, 40, 40, 60, 40], [0]*5])

    def test_controlled_shuffles(self):
        source = np.array(self.data["valid"])
        for j, runs in enumerate(self.data["shuffles"]):
            self.assertEqual(len(runs), 5)
            for run in runs:
                rows = np.array(run)
                np.testing.assert_array_equal(rows[:, 1-j], source[:, 1-j])
                self.assertCountEqual(rows[:, j].tolist(), source[:, j].tolist())

    def test_refits_and_reversal(self):
        d = self.data
        self.assertEqual(d["swap"], [[1-b, g] for b, g in d["valid"]])
        for model, counts in zip(d["models"], [[10, 0], [10, 0], [8, 8]], strict=True):
            self.assertEqual([sum(a == b for a, b in zip(row, d["actual"], strict=True))
                              for row in model["predictions"]], counts)

    def test_invalid_inputs(self):
        for x, y in [([], []), ([[0]], [1]), ([[0, 0]], []),
                     ([[1, 2]], [1]), ([[0, 0]], [-1]), ([[0, 1]], [[0]])]:
            with self.assertRaises(ValueError):
                validate(np.asarray(x), np.asarray(y))
