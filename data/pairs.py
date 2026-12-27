"""Find different medicines filed with the same look, and pull the label text for each side."""
import html, itertools, os, re, time, urllib.request
import pandas as pd

SPL = 'data/raw/spl/'
API = 'https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/%s.xml'
os.makedirs(SPL, exist_ok=True)

t = pd.read_json('data/pills.json')
t['s'] = t.imprint.map(lambda s: ' '.join(sorted(re.findall('[A-Z0-9]+', s))))


def label(setid):
    path = SPL + setid + '.xml'
    if not os.path.exists(path):
        with urllib.request.urlopen(API % setid, timeout=90) as r:
            open(path, 'wb').write(r.read())
        time.sleep(0.4)
    x = open(path, encoding='utf8', errors='ignore').read()
    return re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', x)))


def looks(p):
    """Label sentences that describe this strength's stamp."""
    text, found = label(p.setid), []
    n = re.escape(re.search(r'([\d.]+) \w+(/\w+)?$', p.dose).group(1).lstrip('0') or '0')
    for m in re.finditer(r'deboss|imprint|engrav|emboss|printed', text, re.I):
        bit = text[max(0, m.start() - 170):m.end() + 150]
        score = bool(re.search(r'(?<![\d.])0?' + n + r'(?![\d.])', bit)) + sum(k in bit.upper() for k in p.s.split())
        found.append((-score, len(found), bit))
    return [b for _, _, b in sorted(found)[:2]]


rows = []
for _, g in t[t.clash].groupby(['s', 'color', 'shape', 'kind']):
    for a, b in itertools.combinations(g.itertuples(), 2):
        gap = abs(a.mm - b.mm)
        if a.base != b.base and gap <= 2 and min(a.rx, b.rx) > 1000:
            rows.append((gap, a, b))
rows.sort(key=lambda r: (r[0], -min(r[1].rx, r[2].rx)))

out, seen = [], set()
for gap, a, b in rows:
    k = (a.s, a.color, a.shape, *sorted((a.dose, b.dose)))
    if k in seen:
        continue
    seen.add(k)
    r = {'stamp': a.s, 'color': a.color, 'shape': a.shape, 'gap': round(gap, 1)}
    for side, p in (('a', a), ('b', b)):
        r |= {side + '_' + f: getattr(p, f) for f in ('dose', 'rel', 'mm', 'imprint', 'score', 'setid', 'date', 'rx')}
        r[side + '_maker'] = p.makers[0]
        try:
            r[side + '_text'] = looks(p)
        except Exception as e:
            r[side + '_text'] = ['FAILED ' + str(e)]
    out.append(r)
pd.DataFrame(out).to_json('data/raw/pairs.json', orient='records', indent=1)
print(len(out), 'pairs,', sum('FAILED' in str(r) for r in out), 'with a label that would not load')
