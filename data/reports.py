"""Pairs of medicines named together in FDA adverse event reports of mix-ups. usage: python3 data/reports.py  (reads api.fda.gov, writes data/reports.json)"""
import json
import time
import urllib.request

URL = 'https://api.fda.gov/drug/event.json?limit=100&search='
TERM = 'patient.reaction.reactionmeddrapt.exact:%22{}%22'
SETS = {
    'looks': TERM.format('PRODUCT+APPEARANCE+CONFUSION') + '+AND+occurcountry:US',
    'wrong': '(' + TERM.format('WRONG+PRODUCT+ADMINISTERED') + '+OR+' + TERM.format('WRONG+DRUG') + ')+AND+occurcountry:US',
}


def pages(search):
    url = URL + search + '&sort=receiptdate:asc'
    while url:
        with urllib.request.urlopen(url, timeout=90) as r:
            yield from json.load(r)['results']
            link = r.headers.get('Link') or ''
        url = link.split('>')[0].lstrip('<') if 'rel="next"' in link else None
        time.sleep(0.4)


def substance(d):
    return ((d.get('activesubstance') or {}).get('activesubstancename') or '').upper().rstrip('.')


out = {}
for name, search in SETS.items():
    rows = []
    n = 0
    for r in pages(search):
        n += 1
        terms = {x['reactionmeddrapt'].upper() for x in r['patient']['reaction']}
        suspects = sorted({substance(d) for d in r['patient']['drug'] if d.get('drugcharacterization') in ('1', '3')} - {''})
        blank = any(not substance(d) for d in r['patient']['drug'] if d.get('drugcharacterization') in ('1', '3'))
        if len(suspects) == 2 and not blank:
            rows.append({'id': r['safetyreportid'], 'year': r['receiptdate'][:4], 'pair': suspects, 'names': any('NAME CONFUSION' in t for t in terms),
                         'looks': any('APPEARANCE CONFUSION' in t for t in terms), 'hospital': r.get('seriousnesshospitalization') == '1', 'serious': r.get('serious') == '1'})
    out[name] = {'reports': n, 'two': rows}
    print(name, n, 'reports,', len(rows), 'with two medicines')
json.dump(out, open('data/reports.json', 'w'), indent=1)
