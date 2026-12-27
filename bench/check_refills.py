"""Grade the refill answers against RxNorm codes from the NLM Pillbox file, which the tool never uses."""
import json, re, sys
import pandas as pd

box = pd.read_csv(sys.argv[1], usecols=['product_code', 'rxcui', 'rxstring'], dtype=str, low_memory=False).dropna(subset=['product_code', 'rxcui'])
a = box.product_code.str.split('-', expand=True)
box['k'] = a[0].str.zfill(5) + a[1].str.zfill(4)
code = box.groupby('k').rxcui.agg(lambda s: s.iloc[0] if s.nunique() == 1 else None).dropna()
name = box.drop_duplicates('rxcui').set_index('rxcui').rxstring
pills = json.load(open('data/pills.json'))


def same(x, y):
    # RxNorm gives brands and dose packs their own code. Those are still the same medicine.
    def core(c):
        s = re.sub(r'\s*\[[^\]]*\]', '', str(name.get(c)).lower())
        s = re.sub(r'^\{\d+ \((.*?)\) \} pack$', r'\1', s)
        return re.sub(r'\s+', ' ', s).strip()
    return x == y or core(x) == core(y)


cui = [({code[k] for k in ks if k in code.index}) for ks in json.load(open('data/raw/codes.json'))]
n = {'yes': 0, 'no': 0}
bad = {'yes': [], 'no': []}
for i, j, ans in json.load(open('data/raw/said.json')):
    if len(cui[i]) == 1 == len(cui[j]):
        n[ans] += 1
        if same(*cui[i], *cui[j]) != (ans == 'yes'):
            bad[ans].append((i, j))
for ans in n:
    print(f'said {ans}: {n[ans]} graded, {len(bad[ans])} disagree')
    seen = set()
    for i, j in bad[ans]:
        key = frozenset((pills[i]['dose'] + pills[i]['rel'], pills[j]['dose'] + pills[j]['rel']))
        if key in seen:
            continue
        seen.add(key)
        if len(seen) <= 45:
            x, y = (next(iter(cui[k])) for k in (i, j))
            print('  ', pills[i]['dose'], pills[i]['rel'], '|', pills[j]['dose'], pills[j]['rel'], '||', name.get(x), '|', name.get(y))
    print('   distinct medicines pairs', len(seen))
