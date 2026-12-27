import json
from pathlib import Path
import unittest

from investigator import arena, generate, landing


class InvestigatorTests(unittest.TestCase):
    def test_artifact(self):
        self.assertEqual(generate(), json.loads(Path("public/investigator.json").read_text()))

    def test_masking(self):
        controls = generate()["controls"]
        self.assertEqual([[r[1] for r in controls[k]["snow"][:3]]
                          for k in ("00", "10", "01", "11")],
                         [[False, False, False], [False, False, True],
                          [False, False, False], [False, True, True]])
        for mm in range(10001):
            self.assertEqual(landing(mm, 10, True)[1], mm >= 300)

    def test_error_batches(self):
        controls = generate()["controls"]
        self.assertEqual([controls[k]["game"][0][1] for k in ("00", "10", "01", "11")],
                         [1.5, 3, 2, 4])
        self.assertEqual(arena([None], True, True), [[], None])
        self.assertEqual(arena([0], True, True), [[0], 0])
        self.assertEqual(arena([-6, None, 2], True, True), [[6, 2], 4])

    def test_invalid(self):
        for value in [False, -1, 0.1, None]:
            with self.assertRaises(ValueError):
                landing(value, 10, True)
        for errors in [[], [False], [2.5], ["0"]]:
            with self.assertRaises(ValueError):
                arena(errors, True, True)
