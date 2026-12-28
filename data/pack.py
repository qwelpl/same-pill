"""Shrink the table to what the page needs, one column at a time."""
import json
import pandas as pd

t = pd.read_json('data/pills.json')
t['makers'] = t.makers.str[:3]
t['rx'] = t.rx.astype(int)
t['score'] = t.score.fillna(0).astype(str).str.extract(r'(\d+)')[0].fillna('0').astype(int)
for c in ('app', 'date'):
    t[c] = t[c].astype(str)
sides = json.load(open('data/sides.json'))
t['sides'] = [sides.get(f'{s}|{m}', '') for s, m in zip(t.setid, t.imprint)]
cols = ['base', 'dose', 'name', 'brand', 'rel', 'kind', 'color', 'shape', 'imprint', 'mm', 'score', 'makers', 'setid', 'date', 'clash', 'rx', 'ob', 'te', 'app', 'like', 'repack', 'sides']
out = {'made': '20261227'}
for c in cols:
    v = t[c].tolist()
    if c in ('mm', 'score', 'rx', 'setid', 'clash', 'repack'):
        out[c] = [int(x) for x in v] if c in ('clash', 'repack') else v
        continue
    words = {}
    rows = [[words.setdefault(m, len(words)) for m in x] if isinstance(x, list) else words.setdefault(x, len(words)) for x in v]
    out[c] = {'words': list(words), 'rows': rows}
json.dump(out, open('web/pills.json', 'w'), separators=(',', ':'))
