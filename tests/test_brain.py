import importlib.util
import json
from pathlib import Path
import unittest

if importlib.util.find_spec("torch"):
    import brain


@unittest.skipUnless(importlib.util.find_spec("torch"), "PyTorch needed for M11")
class BrainTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = brain.generate()

    def test_recorded(self):
        ref = json.loads(Path("public/brain.json").read_text())
        self.assertEqual(self.data["seed"], ref["seed"])
        self.assertTrue(set(brain.TRAIN).isdisjoint(brain.VALID))
        for run, expected in zip(self.data["runs"], ref["runs"], strict=True):
            self.assertEqual(run["rate"], expected["rate"])
            self.assertEqual(run["stop"], expected["stop"])
            for f, g in zip(run["frames"], expected["frames"], strict=True):
                self.assertEqual(f["active"], g["active"])
                for key in ["train", "valid", "peak"]:
                    self.assertAlmostEqual(f[key], g[key], delta=max(1, g[key])*1e-5)
                for x, y in zip(f["slopes"], g["slopes"], strict=True):
                    self.assertAlmostEqual(x, y, delta=max(1, abs(y))*1e-5)

    def test_autograd(self):
        for s in self.data["checks"]:
            w, t, h = s["weight"], s["target"], .001
            slope = ((w+h-t)**2 - (w-h-t)**2) / (2*h)
            self.assertAlmostEqual(s["gradient"], slope)
            self.assertAlmostEqual(s["updated"], w - s["rate"]*slope)
            self.assertEqual(s["loss"], (w-t)**2)

    def test_rates(self):
        slow, medium, high, stress = self.data["runs"]
        for run in self.data["runs"]:
            self.assertEqual(run["frames"][0], medium["frames"][0])
            for f in run["frames"]:
                self.assertEqual(f["active"][2], 0)
                self.assertEqual(f["slopes"][2], 0)
        self.assertLess(medium["frames"][-1]["valid"], slow["frames"][-1]["valid"])
        self.assertGreater(high["frames"][-1]["train"], high["frames"][0]["train"])
        self.assertEqual(high["frames"][-1]["active"], [0, 0, 0])
        self.assertEqual(len(stress["frames"]), 1)
        self.assertIn("Nonfinite proposed update", stress["stop"])

    def test_guards(self):
        for rate in [0, -1, float("inf"), float("nan")]:
            with self.assertRaises(ValueError):
                brain.record(rate)
