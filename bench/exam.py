"""Make the refill exam: which pill the bottle is for, which pill is in the hand, and what the person types.
Right answers come from RxNorm codes in the 2020 Pillbox file. Nothing here uses the tool's own code.
usage: python3 bench/exam.py <pillbox.csv> <out.json>"""
import json, random, re, sys
from collections import defaultdict
import pandas as pd

rand = random.Random(20261228)
box = pd.read_csv(sys.argv[1], usecols=['product_code', 'rxcui', 'rxstring'], dtype=str, low_memory=False).dropna(subset=['product_code', 'rxcui'])
part = box.product_code.str.split('-', expand=True)
box['k'] = part[0].str.zfill(5) + part[1].str.zfill(4)
code = box.groupby('k').rxcui.agg(lambda s: s.iloc[0] if s.nunique() == 1 else None).dropna().to_dict()
name = box.drop_duplicates('rxcui').set_index('rxcui').rxstring.to_dict()

pills = json.load(open('data/pills.json'))
cui = []
for ks in json.load(open('data/raw/codes.json')):
    found = {code[k] for k in ks if k in code}
    cui.append(found.pop() if len(found) == 1 else None)


def core(c):
    # A brand and its generic have different codes but the same name once the brand is taken off.
    s = re.sub(r'\s*\[[^\]]*\]', '', str(name.get(c)).lower())
    s = re.sub(r'^\{\d+ \((.*?)\) \} pack$', r'\1', s)
    return re.sub(r'\s+', ' ', s).strip()


med = [core(c) if c else None for c in cui]
drug = [p['base'] for p in pills]
marks = [sorted(re.sub(r'[^A-Z0-9]', '', m) for m in re.split(r'[;\s]+', p['imprint'].upper()) if m) for p in pills]
common = [i for i, p in enumerate(pills) if p['rx'] > 1000 and med[i] and marks[i]]
# Earlier tests only ever put pills with more than 1,000 Medicaid fills in the hand. These are the others.
rare = [i for i, p in enumerate(pills) if p['rx'] <= 1000 and med[i] and marks[i]]
long = {'OVAL', 'CAPSULE'}


def alike(a, b):
    return a['color'] == b['color'] and (a['shape'] == b['shape'] or {a['shape'], b['shape']} <= long) and abs(a['mm'] - b['mm']) <= 2


by_med, by_drug, by_color, by_mark = defaultdict(list), defaultdict(list), defaultdict(list), defaultdict(list)
for i in rare:
    by_med[med[i]].append(i)
    by_drug[drug[i]].append(i)
    by_color[pills[i]['color']].append(i)
    for m in set(marks[i]):
        by_mark[m].append(i)

KINDS = {
    'right refill': lambda b: [i for i in by_med[med[b]] if marks[i] != marks[b]],
    'same drug, wrong strength or release': lambda b: [i for i in by_drug[drug[b]] if med[i] != med[b]],
    'different medicine that looks the same': lambda b: [i for i in by_color[pills[b]['color']] if drug[i] != drug[b] and alike(pills[b], pills[i])],
    'different medicine that shares a mark': lambda b: [i for m in set(marks[b]) for i in by_mark[m] if drug[i] != drug[b]],
}
MISREAD = ['0OQDC', '1IL7', '5S', '8B3', '2Z', '6G', 'UV', 'PR', 'EF', '49', 'MN', 'HN']
NEAR = {'WHITE': 'YELLOW', 'YELLOW': 'ORANGE', 'ORANGE': 'PINK', 'PINK': 'RED', 'RED': 'PINK', 'BLUE': 'GREEN', 'GREEN': 'BLUE', 'PURPLE': 'PINK', 'BROWN': 'ORANGE', 'GRAY': 'WHITE', 'TURQUOISE': 'BLUE', 'BLACK': 'GRAY'}


def misread(stamp):
    at = rand.choice([i for i, c in enumerate(stamp) if c.isalnum()])
    c = stamp[at].upper()
    # Half the time a letter that looks like it, half the time any letter at all.
    like = [x for g in MISREAD if c in g for x in g if x != c]
    pool = like if like and rand.random() < .5 else [x for x in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' if x != c]
    return stamp[:at] + rand.choice(pool) + stamp[at + 1:]


cases = []
for kind, options in KINDS.items():
    seen = set()
    # One case for each medicine and strength, so common drugs with many makers don't count many times.
    for b in rand.sample(common, len(common)):
        if med[b] in seen:
            continue
        fits = options(b)
        if not fits:
            continue
        seen.add(med[b])
        i = rand.choice(fits)
        p, stamp = pills[i], pills[i]['imprint']
        typed = {'as printed': [stamp, p['color'], p['shape']], 'one letter wrong': [misread(stamp), p['color'], p['shape']]}
        if p['color'] in NEAR:
            typed['color a shade off'] = [stamp, NEAR[p['color']], p['shape']]
        if len(marks[i]) > 1:
            typed['one side only'] = [rand.choice(stamp.split(';')) if ';' in stamp else rand.choice(stamp.split()), p['color'], p['shape']]
        cases.append({'kind': kind, 'bottle': b, 'hand': i, 'is': med[b], 'got': med[i], 'typed': typed})
json.dump(cases, open(sys.argv[2], 'w'))
print(len(common), 'bottles,', len(rare), 'pills in the hand never used before')
print(pd.Series([c['kind'] for c in cases]).value_counts().to_string())
