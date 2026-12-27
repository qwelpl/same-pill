import csv, io, sys, zipfile
import xml.etree.ElementTree as ET

V = '{urn:hl7-org:v3}'
CODES = {'SPLCOLOR', 'SPLSHAPE', 'SPLSIZE', 'SPLIMPRINT', 'SPLSCORE', 'SPLIMAGE'}


def looks(node):
    out = {}
    for c in node.findall(f'{V}subjectOf/{V}characteristic'):
        code = c.find(f'{V}code')
        val = c.find(f'{V}value')
        if code is None or val is None or code.get('code') not in CODES:
            continue
        k = code.get('code')
        if k == 'SPLIMAGE':
            ref = val.find(f'{V}reference')
            v = ref.get('value') if ref is not None else ''
        elif k == 'SPLSIZE':
            v = f"{val.get('value')} {val.get('unit')}"
        else:
            v = val.get('displayName') or val.get('value') or (val.text or '').strip()
        out.setdefault(k, []).append(v or '')
    return out


def active(node):
    out = []
    for i in node.findall(f'{V}ingredient'):
        if not (i.get('classCode') or '').startswith('ACTI'):
            continue
        s = i.find(f'{V}ingredientSubstance')
        name = s.findtext(f'{V}name') if s is not None else ''
        moiety = s.findtext(f'{V}activeMoiety/{V}activeMoiety/{V}name') if s is not None else ''
        n, d = i.find(f'{V}quantity/{V}numerator'), i.find(f'{V}quantity/{V}denominator')
        q = '' if n is None else f"{n.get('value')} {n.get('unit')}/{d.get('value') if d is not None else ''}"
        out.append(f'{name}|{moiety}|{i.get("classCode")}|{q}')
    return ' + '.join(sorted(out))


def products(xml):
    root = ET.fromstring(xml)
    setid = root.find(f'{V}setId').get('root')
    ver = root.find(f'{V}versionNumber').get('value')
    date = root.find(f'{V}effectiveTime').get('value')
    org = root.findtext(f'{V}author/{V}assignedEntity/{V}representedOrganization/{V}name') or ''
    for sub in root.iter(f'{V}subject'):
        mp = sub.find(f'{V}manufacturedProduct')
        if mp is None:
            continue
        p = mp.find(f'{V}manufacturedProduct') if mp.find(f'{V}manufacturedProduct') is not None else mp.find(f'{V}manufacturedMedicine')
        if p is None:
            continue
        look = looks(mp)
        parts = [(p, look)]
        for part in p.findall(f'{V}part'):
            q = part.find(f'{V}partProduct')
            if q is not None:
                parts.append((q, looks(part)))
        code = p.find(f'{V}code')
        ndc = code.get('code') if code is not None else ''
        act = mp.find(f'{V}subjectOf/{V}marketingAct')
        end = act.find(f'{V}effectiveTime/{V}high') if act is not None else None
        stat = act.find(f'{V}statusCode') if act is not None else None
        for q, k in parts:
            if not k.get('SPLIMPRINT') and not k.get('SPLSHAPE'):
                continue
            form = q.find(f'{V}formCode')
            gen = q.findtext(f'{V}asEntityWithGeneric/{V}genericMedicine/{V}name') or ''
            pc = q.find(f'{V}code')
            yield [setid, ver, date, org, ndc, pc.get('code') if pc is not None else '',
                   ' '.join((q.findtext(f'{V}name') or '').split()), ' '.join(gen.split()),
                   form.get('displayName') if form is not None else '', active(q),
                   *['; '.join(k.get(c, [])) for c in ('SPLCOLOR', 'SPLSHAPE', 'SPLSIZE', 'SPLIMPRINT', 'SPLSCORE', 'SPLIMAGE')],
                   stat.get('code') if stat is not None else '', end.get('value') if end is not None else '', int(q is not p)]


w = csv.writer(open(sys.argv[2], 'w'))
w.writerow('setid version date maker ndc part_ndc name generic form active color shape size imprint score image status end part'.split())
n = bad = 0
with zipfile.ZipFile(sys.argv[1]) as z:
    for e in z.namelist():
        if not e.endswith('.zip'):
            continue
        n += 1
        try:
            with zipfile.ZipFile(io.BytesIO(z.read(e))) as y:
                x = next(f for f in y.namelist() if f.endswith('.xml'))
                w.writerows(products(y.read(x)))
        except Exception as err:
            bad += 1
            print(e, repr(err)[:120])
print(sys.argv[1], 'labels', n, 'failed', bad)
