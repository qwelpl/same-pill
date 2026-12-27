"""Second opinion on every circled mark. Shares nothing with the solver."""
import json, re, sys
pills = json.load(open('data/pills.json'))
turn = str.maketrans('0125689HIMNOSWXZ', '0125986HIWNOSMXZ')
flat = lambda s: [re.sub('[^A-Z0-9]', '', w) for w in re.split(r'[;\s]+', s.upper())]
raw = lambda s: re.split(r'[;\s]+', s.upper())
bad, none = [], []
for c in json.load(open(sys.argv[1])):
    if c['marks'] is None:
        none.append(c)
        continue
    for o in c['others']:
        words = flat(pills[o]['imprint'])
        seen = lambda m: any(m in w or (not re.search('[^0125689HIMNOSWXZ]', m) and m[::-1].translate(turn) in w) for w in words)
        if all(seen(flat(m)[0]) for m in c['marks']) or not set(c['marks']) <= set(raw(pills[c['pill']]['imprint'])):
            bad.append((pills[c['pill']]['dose'], pills[c['pill']]['imprint'], c['marks'], pills[o]['dose'], pills[o]['imprint']))
print('wrong marks', len(bad), bad[:5])
print('no mark given', len(none))
for c in none[:12]:
    print('  ', pills[c['pill']]['dose'], repr(pills[c['pill']]['imprint']), 'vs', [(pills[o]['dose'], pills[o]['imprint']) for o in c['others']][:2])
