export const SPEED = { ER: 'extended release', DR: 'delayed release', ODT: 'dissolving or chewable' }

// pills.json is stored one column at a time to keep it small.
export const unpack = raw => raw.setid.map((_, i) => {
  const p = {}
  for (const k in raw) {
    if (k === 'made') continue
    const c = raw[k]
    const v = c.words ? c.rows[i] : c[i]
    p[k] = !c.words ? v : Array.isArray(v) ? v.map(n => c.words[n]) : c.words[v]
  }
  p.size = p.mm
  p.repack = !!p.repack
  p.amounts = (p.dose.match(/[\d.]+(?= (?:mg|ug|g|meq)\b)/g) ?? []).map(Number).flatMap(n => n < 1 ? [n, Math.round(n * 1000)] : [n])
  p.marks = p.imprint.toLowerCase().split(';')
  p.clash = !!p.clash
  p.key = p.imprint + '|' + p.base + '|' + p.setid
  p.words = [p.name, p.brand, p.dose, ...p.makers, SPEED[p.rel] ?? '', p.like, p.like.split(' ').pop(), p.imprint.replaceAll(';', ' '), p.imprint.replaceAll(';', '')].join(' ').toLowerCase().replace(/\bug\b/g, 'mcg')
  return p
})
