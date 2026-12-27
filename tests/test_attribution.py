import importlib.util
import json
from pathlib import Path
import unittest

if importlib.util.find_spec("shap"):
    import attribution as lab


@unittest.skipUnless(importlib.util.find_spec("shap"), "SHAP needed for M12")
class AttributionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = lab.generate()

    def test_recording(self):
        ref = json.loads(Path("public/attribution.json").read_text())
        for key in ["flights", "backgrounds", "audit", "trials"]:
            self.assertEqual(self.data[key], ref[key])

    def test_direct_formula(self):
        for bg, group in zip(lab.BACKGROUNDS, self.data["audit"], strict=True):
            km, packs = lab.matrix(bg).mean(axis=0)
            for (x, y), parts, output in zip(lab.AUDIT, group["contributions"],
                                              group["outputs"], strict=True):
                self.assertEqual(parts, [2*(x-km), 4*(y-packs)])
                self.assertEqual(group["base"] + sum(parts), output)
                self.assertEqual(output, 10 + 2*x + 4*y)

    def test_rank_and_load(self):
        mixed, full = self.data["audit"]
        self.assertEqual(mixed["importance"], [4, 1])
        self.assertEqual(mixed["contributions"][0], [-2, 4])
        self.assertEqual(full["contributions"][0], [-4, 0])
        self.assertEqual(mixed["outputs"], full["outputs"])
        for group in self.data["trials"]:
            self.assertEqual(group["outputs"], [14, 18, 22])

    def test_invalid_flights(self):
        for rows in [[], [[0, 0]], [[7, 0]], [[2, -1]], [[2, 3]], [[2, True]],
                     [[2, .5]], [[2]], [[1, 0, 1]]]:
            with self.assertRaises(ValueError):
                lab.matrix(rows)
