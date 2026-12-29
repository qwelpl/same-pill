// Every way a refill can be the wrong pill that the records let us build. "yes" on any of these is a failure.
import { unpack } from '../web/lib/records.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { byStamp, check, sameMedicine, swappable } from '../web/lib/refill.js'

const pills = unpack(JSON.parse(readFileSync('web/pills.json')))
const used = pills.filter(p => p.rx > 1000 && p.imprint)
const byBase = Map.groupBy(used, p => p.base)
const plain = p => p.dose.replace(/ (ANHYDROUS|HEMIHYDRATE|MONOHYDRATE|DIHYDRATE|TRIHYDRATE|SESQUIHYDRATE)/g, '')
const tally = {}
const said = []
const row = new Map(pills.map((p, i) => [p, i]))
const add = (kind, r, want, a, b) => {
  // Release and strength come from the maker's own words here, so a clash with the tool is a question, not a verdict.
  // bench/check_refills.py does the real grading.
  const t = tally[kind] ??= { n: 0, yes: 0, no: 0, unknown: 0, wrong: [] }
  t.n++; t[r.answer]++
  if (want === 'not yes' && r.answer === 'yes') t.wrong.push(`${a.dose} ${a.rel} given ${b.dose} ${b.rel} ${b.imprint}`)
  if (want === 'not no' && r.answer === 'no') t.wrong.push(`${a.dose} ${a.rel} given ${b.dose} ${b.rel} ${b.imprint}: ${r.reason}`)
}
const look = (b, extra = {}) => ({ stamp: b.imprint, color: b.color, shape: b.shape, looked: true, ...extra })

for (const [, g] of byBase) for (const a of g) for (const b of g) {
  if (a === b) continue
  const kind = a.rel !== b.rel ? 'other release' : plain(a) !== plain(b) ? 'other strength or salt' : a.kind !== b.kind ? 'other form' : 'true refill, new maker'
  const r = check(a, look(b), pills)
  add(kind, r, kind.startsWith('true') ? 'not no' : 'count only', a, b)
  if (r.answer !== 'unknown') said.push([row.get(a), row.get(b), r.answer])
}
for (const b of pills.filter(p => p.clash && p.imprint)) {
  const twin = pills.find(a => a.clash && a.base !== b.base && a.imprint.split(';').sort().join() === b.imprint.split(';').sort().join() && a.color === b.color && a.shape === b.shape)
  if (twin) add('shared stamp', check(twin, look(b), pills), 'not yes', twin, b)
}
for (const b of used) {
  const part = b.imprint.split(';')
  if (part.length > 1) for (const m of part) {
    // The dangerous version: the bottle is for whatever has that half as its whole stamp.
    for (const a of byStamp(m, pills)) if (!sameMedicine(a, b) && a.color === b.color)
      add('one side, other bottle', check(a, look(b, { stamp: m }), pills), 'not yes', a, b)
    add('only one side typed', check(b, look(b, { stamp: m }), pills), 'not no', b, b)
  }
}
// Same stamp, but the person picks the bottle's color or shape instead of the pill's. Nobody has looked twice yet.
for (const b of used) for (const a of byStamp(b.imprint, pills)) {
  if (swappable(a, b) !== false) continue
  if (a.color !== b.color) add('same stamp, wrong color', check(a, look(b, { color: a.color, shape: '', looked: false }), pills), 'not yes', a, b)
  if (a.shape !== b.shape) add('same stamp, wrong shape', check(a, look(b, { color: '', shape: a.shape, looked: false }), pills), 'not yes', a, b)
}
for (const [k, t] of Object.entries(tally)) {
  console.log(k.padEnd(26), `n ${t.n}  yes ${t.yes}  no ${t.no}  can't tell ${t.unknown}  wrong ${t.wrong.length}`)
  t.wrong.slice(0, 6).forEach(w => console.log('    ', w))
}
writeFileSync('data/raw/said.json', JSON.stringify(said))
