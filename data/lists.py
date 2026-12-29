"""Draw real pills for real medicine lists. usage: lists.py <nhanes folder> <out.json> <cycle files...>"""
import json, re, sys
import numpy as np
import pandas as pd

folder, out, *cycles = sys.argv[1:]
SALT = r' (?:HYDRO|DIHYDRO|SUCC|FUM|OXAL|SODIUM|POTASS|CALCIUM|MESYL|PHOSPH|MEDOX|BESYL|MALE|MALATE|TRIHYD|DISOD|BENZO|TART|CITR|BROM|ACET|SULF|NITR|ANHYD|HEMI|MONO|PROPYL|MAGN|TOSYL|BISULF|ETEX|AXETIL|PIVOX|\.?\d)'
rng = np.random.default_rng(1)

t = pd.read_json('data/pills.json')
t = t[t.rx > 0]
t['n'] = t.dose.map(lambda d: '; '.join(sorted(re.split(SALT, p)[0] for p in d.split(' + '))))
fam = {n: g.reset_index() for n, g in t.groupby('n')}

rx, who = [], []
for c in cycles:
    a, b = c.split(',')
    r, d = (pd.read_sas(f'{folder}/{f}.xpt', encoding='latin1') for f in (a, b))
    r.columns, d.columns = r.columns.str.upper(), d.columns.str.upper()
    if 'RXDDRUG' not in r:  # the first surveys only give a code
        r = r.merge(pd.read_sas(f'{folder}/DRUG.xpt', encoding='latin1')[['RXDDRGID', 'RXDDRUG']], on='RXDDRGID')
    rx.append(r[['SEQN', 'RXDDRUG']])
    who.append(d[['SEQN', 'RIDAGEYR', next(w for w in ('WTINTPRP', 'WTINT2YR') if w in d)]].set_axis(['SEQN', 'age', 'w'], axis=1))
r = pd.concat(rx).merge(pd.concat(who))
r = r[(r.age >= 65) & r.RXDDRUG.astype(str).str.len().gt(3)]
r['n'] = r.RXDDRUG.map(lambda s: '; '.join(sorted(x.strip() for x in s.split(';'))))
found = r.n.isin(fam)
print(len(r), 'medicines on lists,', round(found.mean(), 3), 'matched to a pill')
print('not matched:', r[~found].n.value_counts().head(8).to_dict())

draws = []
for seqn, g in r[found].groupby('SEQN'):
    names = g.n.unique()
    if len(names) < 2:
        continue
    for _ in range(20):
        picks = [int(fam[n]['index'][rng.choice(len(fam[n]), p=fam[n].rx / fam[n].rx.sum())]) for n in names]
        draws.append({'who': int(seqn), 'w': float(g.w.iloc[0]), 'pills': picks})
json.dump(draws, open(out, 'w'))
print(len(draws) // 20, 'people')
