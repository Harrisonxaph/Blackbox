import importlib.util
import json
import unittest
from pathlib import Path

if importlib.util.find_spec("pandas"):
    from genius import audit, build, evidence, partition


@unittest.skipUnless(importlib.util.find_spec("pandas"), "Pandas needed to regenerate M6 controls")
class GeniusTests(unittest.TestCase):
    def test_artifact(self):
        data = build()
        self.assertEqual(data, json.loads(Path("public/genius.json").read_text()))
        self.assertEqual(data["duplicates"], [9, 11])
        self.assertEqual(len(data["runs"]), 18)

    def test_date_only_is_insufficient(self):
        raw, valid = evidence()
        early, eligible = partition(raw, valid)
        self.assertEqual(set(early.robot) & set(valid.robot), {"R11"})
        self.assertEqual(len(eligible), 8)
        self.assertLess(eligible.day.max(), valid.day.min())
        self.assertTrue(set(eligible.robot).isdisjoint(valid.robot))

    def test_invalid_partitions(self):
        raw, valid = evidence()
        with self.assertRaises(ValueError):
            partition(raw.iloc[:0], valid)
        with self.assertRaises(ValueError):
            partition(raw[raw.robot == "R11"], valid)

    def test_equal_scores_can_hide_a_leak(self):
        raw, valid = evidence()
        clean = audit(raw, valid, "eligible", "heat", "train")
        leaked = audit(raw, valid, "eligible", "heat", "data")
        self.assertEqual((clean["centre"], leaked["centre"]), (6, 7))
        self.assertEqual(clean["hits"], 3)
        self.assertEqual(clean["predictions"], leaked["predictions"])
        valid.loc[0, "heat"] = 65
        self.assertEqual(audit(raw, valid, "eligible", "heat", "train")["centre"], 6)
        self.assertNotEqual(audit(raw, valid, "eligible", "heat", "data")["centre"], 7)
