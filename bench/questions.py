"""Draw refill questions for people's other option, asking a chatbot. usage: questions.py <pillbox.csv>

The right answers come from RxNorm codes in the Pillbox file, which Same Pill never reads.
"""
import json
import random
import re
import sys

import pandas as pd

box = pd.read_csv(sys.argv[1], usecols=['product_code', 'rxcui'], dtype=str, low_memory=False).dropna()
a = box.product_code.str.split('-', expand=True)
box['k'] = a[0].str.zfill(5) + a[1].str.zfill(4)
code = box.groupby('k').rxcui.agg(lambda s: s.iloc[0] if s.nunique() == 1 else None).dropna().to_dict()
pills = json.load(open('data/pills.json'))
for p, ks in zip(pills, json.load(open('data/raw/codes.json'))):
    c = {code[k] for k in ks if k in code}
    p['cui'] = c.pop() if len(c) == 1 else None

random.seed(20261228)
used = [p for p in pills if p['rx'] > 5000 and p['imprint'] and p['cui'] and not p['clash'] and not p['repack']]
random.shuffle(used)
look = lambda p: (p['color'], p['shape'])
half = {}
for p in used:
    parts = [m for m in p['imprint'].split(';') if m]
    for m in parts if len(parts) > 1 else []:
        half.setdefault((m, p['color']), []).append(p)

out, seen = [], set()


def draw(kind, right, pairs, n=8):
    left = n
    for bottle, pill, stamp in pairs:
        if bottle['base'] in seen or not left:
            continue
        seen.add(bottle['base'])
        left -= 1
        out.append(dict(kind=kind, right=right, bottle=bottle['setid'] + '|' + bottle['imprint'], stamp=stamp, color=pill['color'], shape=pill['shape'],
                        says=f"{re.sub(r'(?<!\d)\.', '0.', bottle['dose'].lower()).replace(' ug', ' mcg')}, {'extended release, ' if bottle['rel'] == 'ER' else 'delayed release, ' if bottle['rel'] == 'DR' else ''}made by {bottle['makers'][0]}",
                        mm=pill['mm'], really=f"{pill['dose']}, {pill['makers'][0]}"))


draw('same medicine, new maker', 'yes', ((a, b, b['imprint']) for a in used for b in used if a is not b and a['cui'] == b['cui'] and a['imprint'] != b['imprint']))
draw('different medicine that looks alike', 'no', ((a, b, b['imprint']) for a in used for b in used if a['base'] != b['base'] and look(a) == look(b) and abs(a['mm'] - b['mm']) <= 1))
draw('only one side of a different medicine typed', 'not yes', ((a, b, a['imprint']) for a in used for b in half.get((a['imprint'], a['color']), []) if a['base'] != b['base']))
json.dump(out, open('bench/questions.json', 'w'), indent=1)
for q in out:
    print(q['right'], '|', q['says'], '|', q['stamp'], '|', q['really'])
