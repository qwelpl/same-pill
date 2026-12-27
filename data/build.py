"""Join today's DailyMed looks with the FDA product list into one table of distinct pills."""
import glob, json, re
import pandas as pd

RAW = 'data/raw/'
read = lambda f, **k: pd.read_csv(RAW + f, dtype=str, keep_default_na=False, **k)


def key(s):
    a = s.split('-')
    return a[0].zfill(5) + a[1].zfill(4) if len(a) == 2 else ''


def release(form):
    if 'EXTENDED' in form:
        return 'ER'
    if 'DELAYED' in form:
        return 'DR'
    if re.search('ORALLY DIS|CHEW|EFFER|SOLUBLE|SUSPENSION|SPRINKLE', form):
        return 'ODT'
    return 'IR'


def clean(s, sort=False):
    parts = [p.strip().upper() for p in s.split(';') if p.strip()]
    parts = list(dict.fromkeys(parts))
    return ';'.join(sorted(parts) if sort else parts)


looks = pd.concat([read(f.split('/')[-1]) for f in sorted(glob.glob(RAW + 'part*.csv'))])
looks = looks[(looks.part == '0') & looks['size'].str.endswith(' mm')].drop_duplicates(['ndc', 'color', 'shape', 'size', 'imprint'])
fda = read('product.txt', sep='\t', encoding='cp1252')
fda['k'] = fda.PRODUCTNDC.map(key)
fda = fda[(fda.ROUTENAME == 'ORAL') & fda.DOSAGEFORMNAME.str.match('TABLET|CAPSULE') & fda.SUBSTANCENAME.ne('')]
looks['k'] = looks.ndc.map(key)
d = looks.merge(fda.drop_duplicates('k'), on='k')

pairs = lambda r: sorted(zip(*(str(x).split('; ') for x in (r.SUBSTANCENAME, r.ACTIVE_NUMERATOR_STRENGTH, r.ACTIVE_INGRED_UNIT))))
d['dose'] = [' + '.join(f"{a} {b} {c.replace('/1', '')}" for a, b, c in pairs(r)) for r in d.itertuples()]
d['drug'] = [' + '.join(a for a, _, _ in pairs(r)) for r in d.itertuples()]
d['rel'] = d.DOSAGEFORMNAME.map(release)
d['kind'] = d.DOSAGEFORMNAME.str[0]
d['color'], d['shape'] = d.color.map(lambda s: clean(s, True)), d['shape'].str.upper().str.replace(r'\s*\(.*', '', regex=True)
d['imprint'], d['mm'] = d.imprint.map(clean), d['size'].str.extract(r'([\d.]+)')[0].astype(float)
d = d[(d.color != '') & (d['shape'] != '')]
rx = pd.read_csv(RAW + 'share2025.csv', dtype={'ndc9': str}).set_index('ndc9').rx
d['rx'] = d.k.map(rx).fillna(0)

# The same stamp filed for two different medicines can't be trusted either way.
# FDA's Orange Book says which products may stand in for each other. AB1 and AB3 are not swappable.
ob = read('orange.txt', sep='~')
ob['app'] = ob.Appl_No.str.lstrip('0')
TO_MG = {'G': 1000, 'GM': 1000, 'UG': 0.001, 'MCG': 0.001}


def nums(s):
    found = re.findall(r'(\d*\.?\d+)\s*([A-Z]*)', s.upper().replace(',', ''))
    return tuple(sorted(round(float(x) * TO_MG.get(u, 1), 6) for x, u in found))


books = {}
for r in ob.itertuples():
    strength = r.Strength.split('**')[0].strip()
    books.setdefault(r.app, []).append((nums(strength), f'{r.Ingredient}|{r[2]}|{strength}', r.TE_Code))


def rating(r):
    app = re.sub(r'\D', '', r.APPLICATIONNUMBER).lstrip('0')
    amounts, units = r.ACTIVE_NUMERATOR_STRENGTH.split('; '), r.ACTIVE_INGRED_UNIT.split('; ')
    mine = nums(' ; '.join(a + u.split('/')[0] for a, u in zip(amounts, units)))
    hits = {(k, te) for n, k, te in books.get(app, []) if n == mine}
    if len(hits) != 1:
        return app, '', ''
    return app, *hits.pop()


d[['app', 'ob', 'te']] = [rating(r) for r in d.itertuples()]

# Salt names vary between filings, so compare the active part of the molecule.
def base(active):
    names = {p.split('|')[1].upper().strip() or p.split('|')[0].upper().strip() for p in active.split(' + ') if '|' in p}
    return ' + '.join(sorted(re.sub(r' (ANHYDROUS|(HEMI|MONO|DI|TRI)HYDRATE)$', '', n) for n in names))


d['base'] = d.active.map(base)
d.loc[d.base == '', 'base'] = d.drug
d['strength'] = d.ACTIVE_NUMERATOR_STRENGTH.map(lambda s: ';'.join(sorted(s.split('; '))))
stamp = d.imprint.map(lambda s: ' '.join(sorted(re.findall('[A-Z0-9]+', s))))
g = d.assign(s=stamp + '|' + d.color + '|' + d['shape']).groupby('s')
d['clash'] = (stamp != '') & (g.base.transform('nunique') > 1)

REPACK = re.compile(r'REPACK|PREPACK|PACKAG|PREFERRED PH|QUALITY CARE|A-S MEDIC|PROFICIENT|NUCARE|DIRECT.?RX|PD-RX|UNIT DOSE|LEGACY|AVKARE|AVPAK|MAJOR|'
                    r'MCKESSON|CARDINAL|GOLDEN STATE|AMERICAN HEALTH|QUALLENT|NORTHWIND|SCHEIN|APHENA|ADVANCED RX|MEDSOURCE|LAKE ERIE|ST\.? MARY|'
                    r'DENTON|ASCLEMED|MARLEX|CHATEAU|BLENHEIM|REBEL|PHYSICIANS TOTAL|ALTURA|KEYSTONE|SPORTPHARM|QPHARMA|BRYANT|MEDVANTX|CLINICAL SOL|HJ HARKINS|CONTRACT PH', re.I)
original = lambda s: [m for m in dict.fromkeys(s) if not REPACK.search(m)]

ids = ['base', 'drug', 'dose', 'rel', 'ob', 'te', 'kind', 'color', 'shape', 'imprint']
t = d.sort_values('rx', ascending=False).groupby(ids, sort=False).agg(
    mm=('mm', 'median'), spread=('mm', lambda s: s.max() - s.min()), name=('NONPROPRIETARYNAME', 'first'), brand=('PROPRIETARYNAME', 'first'),
    makers=('LABELERNAME', lambda s: (original(s) + [m for m in dict.fromkeys(s) if REPACK.search(m)])[:6]),
    repack=('LABELERNAME', lambda s: not original(s)), score=('score', 'first'), app=('app', 'first'), setid=('setid', 'first'),
    date=('date', 'max'), codes=('k', lambda s: sorted(set(s))), clash=('clash', 'max'), rx=('rx', 'sum')).reset_index()
# Same drug, strength and "extended release", but more than one FDA group. Name the brand each group stands in for.
brands = {}
for app in books.values():
    for _, k, te in app:
        for c in te.split(','):
            brands.setdefault(k, {}).setdefault(c, set())
for r in ob[ob.Appl_Type == 'N'].itertuples():
    k = f"{r.Ingredient}|{r[2]}|{r.Strength.split('**')[0].strip()}"
    for c in r.TE_Code.split(','):
        if c.startswith('A') and r.Trade_Name.split()[0] not in r.Ingredient:
            brands[k][c].add(r.Trade_Name.title().replace(' Xl', ' XL').replace(' Sr', ' SR').replace(' Cd', ' CD').replace(' La', ' LA'))


def stands_for(k, te):
    groups = {c: b for c, b in brands.get(k, {}).items() if re.match(r'AB\d', c)}
    if len(groups) < 2 or ',' in te:
        return ''
    return ' or '.join(sorted(groups.get(te, [])))


t['like'] = [stands_for(k, te) for k, te in zip(t.ob, t.te)]
t.codes.to_json(RAW + 'codes.json', orient='values')
t = t.drop(columns='codes')
t.to_json('data/pills.json', orient='records')
print(json.dumps({'products': len(d), 'pills': len(t), 'medicines': t.drug.nunique(), 'doses': t.dose.nunique(),
                  'rated by FDA': int((t.te != '').sum()), 'found in the Orange Book': int((t.ob != '').sum()),
                  'blank stamp': int((t.imprint == '').sum()), 'stamp filed for two medicines': int(t.clash.sum()),
                  'size filed over 1 mm apart': int((t.spread > 1).sum()), 'scripts M': round(t.rx.sum() / 1e6)}, indent=1))
