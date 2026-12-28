"""Which side of the pill is each mark on? Reads the sentence in the label that describes the tablet.

usage: sides.py <cache folder>
"""
import html
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
pills = sorted(json.load(open('data/pills.json')), key=lambda p: -p['rx'])
pills = [p for p in pills if len([m for m in p['imprint'].split(';') if m]) == 2 and not p['clash']][:700]
OTHER = re.compile(r'(on |the )?(the )?(other|reverse|opposite|second|obverse) (side|face)|on the (other|reverse)|other side', re.I)


def text(setid):
    f = cache / (setid + '.txt')
    if not f.exists():
        url = f'https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/{setid}.xml'
        try:
            xml = urllib.request.urlopen(url, timeout=60).read().decode('utf8', 'ignore')
        except Exception as e:
            print('skip', setid, e, file=sys.stderr)
            return ''
        t = html.unescape(re.sub(r'<[^>]+>', ' ', xml))
        t = re.sub(r'\s+', ' ', t)
        # Only the parts about looks, so the cache stays small.
        keep = [t[max(0, m.start() - 350):m.end() + 350] for m in re.finditer(r'deboss|emboss|engrav|imprint|on one side', t, re.I)]
        f.write_text('\n'.join(keep))
        time.sleep(0.3)
    return f.read_text()


def side(p):
    a, b = [m for m in p['imprint'].split(';') if m]
    votes = {'two': 0, 'one': 0}
    find = lambda m, t: [x.start() for x in re.finditer(r'(?<![A-Za-z0-9])' + r'\s*'.join(map(re.escape, m.replace(' ', ''))) + r'(?![A-Za-z0-9])', t)]
    for t in text(p['setid']).split('\n'):
        for i in find(a, t):
            for j in find(b, t):
                lo, hi = min(i, j), max(i, j)
                if hi - lo > 160 or '. ' in t[lo:hi]:
                    continue
                between, after = t[lo:hi], t[hi:hi + 90].split('. ')[0]
                if re.search(r'one (side|face)', between, re.I) or (OTHER.search(between)):
                    votes['two'] += 1
                elif re.search(r'(above|below|left|right|either side|each side|bisect|score|break)', between + after, re.I) or re.search(r'one (side|face)', after, re.I):
                    votes['one'] += 1
    if votes['two'] == votes['one'] == 0:
        # A logo is filed as a letter but the label text can't show it, so go by the mark that is there.
        whole = text(p['setid'])
        there = [m for m in (a, b) if find(m, whole)]
        if len(there) == 1:
            for t in whole.split('\n'):
                for i in find(there[0], t):
                    near = t[max(0, i - 90):i + 110]
                    if re.search(r'one (side|face)', near, re.I) and re.search(r'(other|reverse)', near, re.I):
                        return 'two'
    if votes['two'] == votes['one']:
        return None
    return max(votes, key=votes.get)


# Read by eye on the labels. The first shows its M only as a picture, on the side without the 0552.
# flat means both marks on one side and the score on the other. A bar splits the sides when there are three marks.
BY_EYE = {
    '928227bf-89c5-4c64-9823-0e84cc669388|M;0552': 'two',
    '1ba8c407-9613-4319-ac40-0a429cb0f3f4|EP;127': 'one',
    'fd85395e-6a0b-4072-a80b-36095c0c6dd6|AN;361': 'flat',
    '768563dc-a619-44dc-b97f-1a7e71fd56a0|SP;IT;50': 'SP;IT|50',
}

out, seen = dict(BY_EYE), {'two': 0, 'one': 0, None: 0}
for n, p in enumerate(pills):
    s = side(p)
    seen[s] += 1
    if s and p['setid'] + '|' + p['imprint'] not in BY_EYE:
        out[p['setid'] + '|' + p['imprint']] = s
print(seen)
json.dump(out, open('data/sides.json', 'w'), indent=0, sort_keys=True)
