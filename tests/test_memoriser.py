import json
import unittest
from pathlib import Path
from memoriser import build, select, predict


class MemoriserTests(unittest.TestCase):
    def test_artifact(self):
        self.assertEqual(json.loads(Path('public/memoriser.json').read_text()), build())

    def test_disjoint_development_rows(self):
        data = build()
        rows = data['train'] + data['validation']
        self.assertEqual(len(set(row['id'] for row in rows)), 136)
        self.assertEqual(len(set(row['x'] for row in rows)), 136)
        self.assertNotIn('test', data)

    def test_selection(self):
        self.assertEqual(select([58, 77, 96], [17, 34, 28], True), [1, 2])
        self.assertEqual(select([58, 77, 96], [17, 34, 28]), [1, 1])
        self.assertEqual(select([2, 1, 5], [4, 4, 4]), [0, 0])

    def test_ties(self):
        train = [dict(x=10, y=1), dict(x=20, y=0)]
        self.assertEqual(predict(train, 15, 1), 1)
        self.assertEqual(predict(train, 15, 0), 0)
