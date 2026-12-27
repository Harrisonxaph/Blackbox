import importlib.util
import json
import unittest
from pathlib import Path

if importlib.util.find_spec("numpy"):
    from pipeline import build, fit, matrix, errors, transform, predict


@unittest.skipUnless(importlib.util.find_spec("numpy"), "NumPy needed to regenerate M7 controls")
class PipelineTests(unittest.TestCase):
    def test_artifact(self):
        data = build()
        self.assertEqual(data, json.loads(Path("public/pipeline.json").read_text()))
        self.assertEqual(data["controls"][0]["output"][0], 120042)
        self.assertEqual(data["controls"][-1]["output"], [7, 6, 9, 14])

    def test_training_transform(self):
        data = build()
        model = data["model"]
        self.assertEqual(model["weights"], [2, 4, 8])
        x = transform(data["training"], model)
        self.assertEqual(predict(x, model).tolist(), data["fuel"])
        self.assertEqual(transform([[5, 300]], model).tolist(), [[0.25, 0.5]])

    def test_bad_shapes_and_ranges(self):
        for rows in [[], [5, 300], [[1]], [[2, 3, 4]], [[None, 4]], [[False, 4]], [[float("nan"), 1]], [["5", "300"]]]:
            with self.assertRaises(ValueError):
                matrix(rows)
        with self.assertRaises(ValueError):
            fit([[1, 4], [1, 5]], [2, 4])

    def test_error_metrics(self):
        self.assertEqual(errors([7, 6, 9, 14], [8, 5, 8, 21]), dict(mae=2.5, mse=13))
        for p, y in [([], []), ([1], [1, 2]), ([[1]], [1]), ([float("inf")], [1])]:
            with self.assertRaises(ValueError):
                errors(p, y)
