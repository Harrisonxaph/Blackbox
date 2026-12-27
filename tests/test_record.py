import json
import unittest
from pathlib import Path
from record import record, FIXED


class RecordTests(unittest.TestCase):
    def test_artifact(self):
        data = json.loads(Path("public/data.json").read_text())
        for c in data["cases"]:
            for name, src in [('broken', c['original']), ('fixed', FIXED)]:
                self.assertEqual(record(src, c['p'], c['a']), c[name])
            self.assertEqual(c['broken'][-1]['output'], '1.0')
        fixed = data['cases'][0]['fixed']
        self.assertEqual(fixed[-1]['output'], '0.6')
        self.assertEqual([s['i'] for s in fixed if s['line']==4], [0,1,3])

    def test_validation(self):
        for x,y in [([],[]),([1],[]),([1],[2]),([False],[0])]:
            with self.assertRaises(ValueError):
                record(FIXED,x,y)

    def test_controls(self):
        for p,a,n in [([1],[1],1),([0],[1],0),([1,0],[0,1],0),([0,1],[0,1],2)]:
            self.assertEqual(record(FIXED,p,a)[-1]['correct'], n)
