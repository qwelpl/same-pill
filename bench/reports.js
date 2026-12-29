// Are medicines that people really mixed up more likely to look alike here than chance? TESTS.md has the plan.
import { readFileSync, writeFileSync } from 'node:fs'
import { unpack } from '../web/lib/records.js'
import { alike, tell } from '../web/lib/tell.js'

const pills = unpack(JSON.parse(readFileSync('web/pills.json'))).map((p, i) => ({ ...p, i })).filter(p => p.rx > 0)
const reports = JSON.parse(readFileSync('data/reports.json'))
const ROUNDS = 10000

// The same medicine by the name on its label, salt and all, or by its plain name.
const key = names => [...names].sort().join('\\')
const byName = new Map()
const add = (k, p) => byName.has(k) ? byName.get(k).add(p) : byName.set(k, new Set([p]))
for (const p of pills) {
  add(key(p.dose.split(' + ').map(d => d.replace(/ [\d.]+ .*$/, ''))), p)
  add(key(p.base.split(/ \+ |; /)), p)
}
const family = new Map()
const pillsFor = s => {
  if (!family.has(s)) {
    const hit = byName.get(key(s.split('\\')))
    // Every salt of the same medicine counts as that medicine.
    const bases = new Set([...hit ?? []].map(p => p.base))
    family.set(s, pills.filter(p => bases.has(p.base)))
  }
  return family.get(s)
}
const id = s => [...new Set(pillsFor(s).map(p => p.base))].sort().join('|')

const RULES = { 'within 2 mm': 2, 'within 1 mm': 1, 'color and shape only': Infinity }
const cache = new Map()
function chance(a, b, mm) {
  const k = [id(a), id(b)].sort().join(' / ') + mm
  if (!cache.has(k)) {
    let same = 0, all = 0
    for (const p of pillsFor(a)) for (const q of pillsFor(b)) { const w = p.rx * q.rx; all += w; if (alike(p, q, mm)) same += w }
    cache.set(k, same / all)
  }
  return cache.get(k)
}

const mean = a => a.reduce((n, x) => n + x, 0) / a.length
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32 }

function run(name, rows) {
  const usable = rows.filter(r => r.pair.every(s => pillsFor(s).length) && id(r.pair[0]) !== id(r.pair[1]))
  const pairs = [...new Map(usable.map(r => [r.pair.map(id).sort().join(' / '), r.pair])).values()]
  console.log(`\n${name}: ${rows.length} reports with two medicines, ${usable.length} where both are pills on record, ${pairs.length} different pairs`)
  if (pairs.length < 2) return pairs
  for (const [rule, mm] of Object.entries(RULES)) {
    const real = mean(pairs.map(([a, b]) => chance(a, b, mm))), next = seeded(20261228)
    const slots = pairs.flat(), sums = []
    for (let r = 0; r < ROUNDS; r++) {
      for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1));[slots[i], slots[j]] = [slots[j], slots[i]] }
      let sum = 0, n = 0
      for (let i = 0; i < slots.length; i += 2) if (id(slots[i]) !== id(slots[i + 1])) { sum += chance(slots[i], slots[i + 1], mm); n++ }
      sums.push(sum / n)
    }
    const beat = sums.filter(s => s < real).length / ROUNDS
    console.log(`  ${rule}: reported pairs ${(100 * real).toFixed(1)}%, shuffled ${(100 * mean(sums)).toFixed(1)}%, higher than ${(100 * beat).toFixed(1)}% of shuffles`)
  }
  if (process.argv[2] === 'list') for (const [a, b] of [...pairs].sort((x, y) => chance(...y, 2) - chance(...x, 2)).slice(0, 25))
    console.log(`    ${(100 * chance(a, b, 2)).toFixed(0).padStart(3)}%  ${id(a)} / ${id(b)}  ${usable.filter(r => r.pair.map(id).sort().join() === [a, b].map(id).sort().join()).map(r => r.id + (r.hospital ? ' hospital' : '')).join(', ')}`)
  return pairs
}

// For every look-alike mix of makers in a reported pair, is there a safe mark on both pills?
function helped(pairs, file) {
  const cues = [], shares = []
  for (const [a, b] of pairs) {
    let all = 0, told = 0
    for (const p of pillsFor(a)) for (const q of pillsFor(b)) if (alike(p, q)) {
      const one = tell(p, [q]), two = tell(q, [p]), w = p.rx * q.rx
      all += w
      if (one && two) told += w
      cues.push({ pill: p.i, others: [q.i], marks: one?.show ?? null }, { pill: q.i, others: [p.i], marks: two?.show ?? null })
    }
    if (all) shares.push([told / all, id(a), id(b)])
  }
  console.log(`\n${shares.length} of ${pairs.length} pairs have a look-alike mix. A safe mark on both pills: ${(100 * mean(shares.map(s => s[0]))).toFixed(1)}% of mixes, averaged over pairs`)
  for (const [s, a, b] of shares.sort((x, y) => x[0] - y[0]).slice(0, 6)) console.log(`    ${(100 * s).toFixed(0).padStart(3)}%  ${a} / ${b}`)
  if (file) writeFileSync(file, JSON.stringify(cues))
}

const looked = run('Reported as confusing to look at', reports.looks.two)
run('Wrong medicine given, no name mix-up mentioned', reports.wrong.two.filter(r => !r.names))
helped(looked, process.argv[3])
