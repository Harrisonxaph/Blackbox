import json
import unittest
from pathlib import Path

from qualification import controls, record, VALIDATION, FINAL


class FlightTests(unittest.TestCase):
    def test_artifact(self):
        self.assertEqual(json.loads(json.dumps(controls())),
                         json.loads(Path("public/qualification.json").read_text()))

    def test_distinct_flights(self):
        self.assertFalse(set(VALIDATION) & set(FINAL))
        self.assertEqual(record(VALIDATION, False), [
            [False, True], [True, True], [False, True], [True, True]])
        for rows in (VALIDATION, FINAL):
            self.assertEqual(sum(hit for _, hit in record(rows, True)), 2)
            self.assertEqual(sum(label for _, label in rows), 3)

    def test_invalid(self):
        for rows in ([], [(1, 0)], [(False, True)], [(101, False)], [(-1, True)]):
            with self.assertRaises(ValueError):
                record(rows, True)
