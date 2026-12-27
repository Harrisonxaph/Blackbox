import json
import unittest
from pathlib import Path
from matrix import build, tally


class MatrixTests(unittest.TestCase):
    def test_artifact(self):
        self.assertEqual(json.loads(Path("public/matrix.json").read_text()),
                         json.loads(json.dumps(build())))

    def test_orientation(self):
        a, p = [0, 1, 1], [1, 0, 0]
        self.assertEqual(tally(a, p)[-1], {0: {0: 0, 1: 1}, 1: {0: 2, 1: 0}})
        self.assertEqual(tally(a, p, True)[-1], tally(p, a)[-1])
        self.assertEqual(tally([1], [0])[0][0], {0: 0, 1: 0})

    def test_guard(self):
        for a, p in [([], []), ([0], []), ([0], [2]), ([True], [0]), ([1.0], [0])]:
            with self.assertRaises(ValueError):
                tally(a, p)
