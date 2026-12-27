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
# Salt names vary between filings, so compare the active part of the molecule.
def base(active):
    return ' + '.join(sorted({p.split('|')[1].upper().strip() or p.split('|')[0].upper().strip() for p in active.split(' + ') if '|' in p}))


d['base'] = d.active.map(base)
d.loc[d.base == '', 'base'] = d.drug
d['strength'] = d.ACTIVE_NUMERATOR_STRENGTH.map(lambda s: ';'.join(sorted(s.split('; '))))
stamp = d.imprint.map(lambda s: ' '.join(sorted(re.findall('[A-Z0-9]+', s))))
g = d.assign(s=stamp + '|' + d.color + '|' + d['shape']).groupby('s')
d['clash'] = (stamp != '') & (g.base.transform('nunique') > 1)

ids = ['base', 'drug', 'dose', 'rel', 'kind', 'color', 'shape', 'imprint']
t = d.sort_values('rx', ascending=False).groupby(ids, sort=False).agg(
    mm=('mm', 'median'), spread=('mm', lambda s: s.max() - s.min()), name=('NONPROPRIETARYNAME', 'first'), brand=('PROPRIETARYNAME', 'first'),
    makers=('LABELERNAME', lambda s: list(dict.fromkeys(s))[:6]), score=('score', 'first'), setid=('setid', 'first'),
    date=('date', 'max'), clash=('clash', 'max'), rx=('rx', 'sum')).reset_index()
t.to_json('data/pills.json', orient='records')
print(json.dumps({'products': len(d), 'pills': len(t), 'medicines': t.drug.nunique(), 'doses': t.dose.nunique(),
                  'blank stamp': int((t.imprint == '').sum()), 'stamp filed for two medicines': int(t.clash.sum()),
                  'size filed over 1 mm apart': int((t.spread > 1).sum()), 'scripts M': round(t.rx.sum() / 1e6)}, indent=1))
