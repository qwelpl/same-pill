"""How far does the share of people with look-alikes move when the guesses about makers and strengths change?
usage: range.py <nhanes folder> <rx file,demo file> ..."""
import json, re, sys
import numpy as np
import pandas as pd

folder, *cycles = sys.argv[1:]
sys.path.insert(0, 'data')
SALT = re.search(r"SALT = r'(.*)'", open('data/lists.py').read()).group(1)
rng = np.random.default_rng(1)
DRAWS = 40

t = pd.read_json('data/pills.json', dtype={'imprint': str})
old = pd.read_csv('data/raw/share2019.csv', dtype={'ndc9': str}).set_index('ndc9').rx.to_dict()
t['rx2019'] = [sum(old.get(k, 0) for k in ks) for ks in json.load(open('data/raw/codes.json'))]
t = t[(t.rx > 0) & t.mm.notna()].reset_index(drop=True)
t['n'] = t.dose.map(lambda d: '; '.join(sorted(re.split(SALT, p)[0] for p in d.split(' + '))))
t['look'] = pd.factorize(t.color.map(lambda c: '/'.join(sorted(re.split(r';\s*', c.upper())))) + '|' + t['shape'].replace({'OVAL': 'LONG', 'CAPSULE': 'LONG'}))[0]
t['strength'] = t.dose + t.rel

rx, who = [], []
for c in cycles:
    r, d = (pd.read_sas(f'{folder}/{f}.xpt', encoding='latin1') for f in c.split(','))
    r.columns, d.columns = r.columns.str.upper(), d.columns.str.upper()
    w = next(w for w in ('WTINTPRP', 'WTINT2YR') if w in d)
    rx.append(r[['SEQN', 'RXDDRUG']])
    who.append(d[['SEQN', 'RIDAGEYR', w, 'SDMVSTRA', 'SDMVPSU']].set_axis(['SEQN', 'age', 'w', 'stratum', 'psu'], axis=1))
r = pd.concat(rx).merge(pd.concat(who))
r = r[(r.age >= 65) & r.RXDDRUG.astype(str).str.len().gt(3)]
r['n'] = r.RXDDRUG.map(lambda s: '; '.join(sorted(x.strip() for x in s.split(';'))))
r = r[r.n.isin(set(t.n))].drop_duplicates(['SEQN', 'n'])
r = r[r.groupby('SEQN').n.transform('size') >= 2]
fam = {n: g for n, g in t.groupby('n')}
people = r.drop_duplicates('SEQN')[['SEQN', 'w', 'stratum', 'psu']].reset_index(drop=True)
lists = r.groupby('SEQN').n.apply(list).reindex(people.SEQN).tolist()
print(len(people), 'people aged 65 and over on 2 or more of these medicines')


def chance(g, strength, maker):
    """Odds of each pill of one medicine, from odds for the strength and odds for the maker of that strength."""
    size = g.groupby('strength').rx.transform('sum')
    s = {'medicaid 2025': size, 'most common': (size == size.max()) * 1., 'all equal': size * 0 + 1.}[strength]
    w = {'medicaid 2025': g.rx, 'medicaid 2019': g.rx2019, 'all equal': g.rx * 0 + 1.,
         'biggest three': g.rx.where(g.groupby('strength').rx.rank(ascending=False) <= 3, 0),
         'most common': (g.rx == g.groupby('strength').rx.transform('max')) * 1.}[maker]
    total = w.groupby(g.strength).transform('sum')
    w = w.where(total > 0, g.rx)
    p = s * w / w.groupby(g.strength).transform('sum')
    return (p / p.sum()).to_numpy()


def run(strength='medicaid 2025', maker='medicaid 2025', mm=2, stamped=False):
    drawn = {}
    for n in set(r.n):
        g = fam[n]
        if stamped and (g.imprint != '').any():
            g = g[g.imprint != '']
        drawn[n] = (g['look'].to_numpy(), g.mm.to_numpy(), chance(g, strength, maker))
    hit = np.zeros(len(people))
    for i, names in enumerate(lists):
        look, size = [], []
        for n in names:
            a, b, p = drawn[n]
            k = rng.choice(len(p), DRAWS, p=p)
            look.append(a[k]); size.append(b[k])
        look, size = np.array(look), np.array(size)
        same = (look[:, None] == look[None]) & (abs(size[:, None] - size[None]) <= mm)
        hit[i] = np.triu(same.transpose(2, 0, 1), 1).any((1, 2)).mean()
    return hit


def interval(hit):
    # Survey clusters: drop one of the two in each stratum and double the other, many times.
    out = []
    cells = people.groupby(['stratum', 'psu']).ngroup().to_numpy()
    by = people.assign(cell=cells).drop_duplicates('cell').groupby('stratum').cell.apply(list)
    for _ in range(1000):
        times = np.zeros(cells.max() + 1)
        for c in by:
            pick = rng.choice(c, max(1, len(c) - 1))
            for x in pick:
                times[x] += len(c) / max(1, len(c) - 1)
        w = people.w.to_numpy() * times[cells]
        out.append((hit * w).sum() / w.sum())
    return np.percentile(out, [2.5, 97.5])


ways = {
    'as published: strength and maker by 2025 Medicaid share': {},
    'maker by 2019 share': dict(maker='medicaid 2019'),
    'only the three biggest makers of each': dict(maker='biggest three'),
    'always the most common maker': dict(maker='most common'),
    'every maker equally likely': dict(maker='all equal'),
    'always the most common strength': dict(strength='most common'),
    'every strength equally likely': dict(strength='all equal'),
    'every strength and maker equally likely': dict(strength='all equal', maker='all equal'),
    'sizes within 1 mm': dict(mm=1),
    'the same size in whole mm': dict(mm=0),
    'sizes within 3 mm': dict(mm=3),
}
for name, how in ways.items():
    hit = run(**how)
    lo, hi = interval(hit)
    print(f'{name:58} {100 * np.average(hit, weights=people.w):.1f}%  ({100 * lo:.1f} to {100 * hi:.1f})', flush=True)
