// Can the pharmacy avoid look-alikes by picking among makers FDA rates as interchangeable?
// usage: node bench/prevent.js <building lists> <test lists>
import { unpack } from '../web/lib/records.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { choose, clashes, makers, sameFace, sameLook, twins } from '../web/lib/shelf.js'
import { fixed } from '../web/lib/swap.js'

const pills = unpack(JSON.parse(readFileSync('web/pills.json')))
const [building, testing] = process.argv.slice(2, 4).map(f => JSON.parse(readFileSync(f)))
let gaveUp = 0
const SEEDS = [1, 2, 3, 4, 5]

const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const memo = new Map()
const all = i => memo.get(i) ?? memo.set(i, makers(pills[i], pills)).get(i)

const sales = [...Map.groupBy(pills.filter(p => p.rx > 0), p => p.app)].map(([app, g]) => ({ app, rx: g.reduce((n, p) => n + p.rx, 0) }))
// A shelf holds k makers of each medicine, drawn by how much each one sells. With one main supplier,
// five companies are ten times as likely to be the ones on it.
function shelf(options, k, rand, main) {
  const left = [...options], out = [], weight = p => p.rx * (main?.has(p.app) ? 10 : 1)
  while (out.length < k && left.length) {
    let x = rand() * left.reduce((n, p) => n + weight(p), 0), i = 0
    while (i < left.length - 1 && (x -= weight(left[i])) > 0) i++
    out.push(...left.splice(i, 1))
  }
  return out
}

const pct = x => (100 * x).toFixed(1)
function counter(k, oneSupplier) {
  const rows = SEEDS.map(seed => {
    const rand = random(seed * 1000 + k), sum = {}
    let w = 0
    const add = (name, list, before) => {
      const s = sum[name] ??= { people: 0, pairs: 0, look: 0, pills: 0 }
      const n = clashes(list)
      s.people += pct1 * (n > 0); s.pairs += pct1 * n
      s.look += pct1 * list.filter((p, i) => !sameLook(p, before[i])).length; s.pills += pct1 * list.length
    }
    let pct1
    for (const d of testing) {
      pct1 = d.w; w += d.w
      const main = oneSupplier && new Set(shelf(sales, 5, rand).map(c => c.app))
      const before = d.pills.map(i => pills[i])
      const have = d.pills.map(i => shelf(all(i), k, rand, main))
      const most = have.map(h => [...h].sort((a, b) => b.rx - a.rx))
      add('whatever is picked up', have.map(h => h[0]), before)
      add('most common maker', most.map(h => h[0]), before)
      const { usual, picks, exact } = choose(most, before)
      if (!exact) gaveUp++
      add('same maker as before', usual, before)
      add('Same Pill', picks, before)
      picks.forEach((p, i) => {
        if (p !== usual[i] && fixed(p)) throw Error('changed a medicine it must leave alone')
        // Read straight from the Orange Book codes, not from the rule the page uses.
        const codes = q => (q.te ?? '').split(',').filter(c => c[0] === 'A'), b = before[i]
        if (p !== b && !(b.ob && b.ob === p.ob && (b.app === p.app || codes(b).some(c => codes(p).includes(c))))) throw Error('FDA has not rated this swap')
      })
    }
    return Object.fromEntries(Object.entries(sum).map(([n, s]) => [n, { people: s.people / w, pairs: s.pairs / w, look: s.look / s.pills }]))
  })
  console.log(`\n${k} maker${k > 1 ? 's' : ''} of each medicine in stock${oneSupplier ? ', one main supplier' : ''}`)
  for (const name of Object.keys(rows[0])) {
    const v = key => rows.map(r => r[name][key])
    const mean = key => v(key).reduce((a, b) => a + b) / rows.length
    console.log('  ' + name.padEnd(24), `people with look-alikes ${pct(mean('people'))}% (${pct(Math.min(...v('people')))} to ${pct(Math.max(...v('people')))})  pairs per person ${mean('pairs').toFixed(3)}  pills that change look ${pct(mean('look'))}%`)
  }
}

if (!process.env.QUICK) for (const k of [1, 2, 3]) counter(k)
if (!process.env.QUICK) counter(2, true)

// Is it only gaining from pills a hair over the 2 mm line? Here size doesn't count at all, only color and shape.
{
  const rand = random(77), t = { usual: 0, picked: 0 }
  let w = 0
  for (const d of testing) {
    const before = d.pills.map(i => pills[i]), most = d.pills.map(i => shelf(all(i), 2, rand).sort((a, b) => b.rx - a.rx))
    w += d.w
    t.usual += d.w * !!clashes(most.map(h => h[0]), sameFace)
    t.picked += d.w * !!clashes(choose(most, before).picks, sameFace)
  }
  console.log(`\nSame color and shape at any size, 2 makers in stock\n  most common maker ${pct(t.usual / w)}%  Same Pill ${pct(t.picked / w)}%`)
}

// The other way in: one maker per medicine for the whole pharmacy, picked once from the building lists.
const key = i => all(i).map(p => pills.indexOf(p)).join()
const keys = pills.map((p, i) => p.rx > 0 ? null : '')
const k = i => keys[i] ??= key(i)
const shelves = new Map()
for (const d of [...building, ...testing]) for (const i of d.pills) if (!shelves.has(k(i))) shelves.set(k(i), { options: all(i), at: all(i)[0] })
const together = new Map()
for (const d of building) {
  const ks = [...new Set(d.pills.map(k))]
  for (const a of ks) for (const b of ks) if (a !== b) {
    if (!together.has(a)) together.set(a, new Map())
    together.get(a).set(b, (together.get(a).get(b) ?? 0) + d.w)
  }
}
const cost = (a, p) => { let n = 0; for (const [b, w] of together.get(a)) if (twins(p, shelves.get(b).at)) n += w; return n }
const stock = () => {
  let people = 0, w = 0
  for (const d of testing) { w += d.w; if (clashes(d.pills.map(i => shelves.get(k(i)).at))) people += d.w }
  return people / w
}
const start = pct(stock())
const free = [...shelves].filter(([a, s]) => s.options.length > 1 && !fixed(s.options[0]) && together.has(a))
console.log(`\nOne maker of each medicine for everyone\n  the most common maker of each: ${start}% of people have look-alikes`)
const changes = []
for (let n = 1; n <= 40; n++) {
  let best = { gain: 0 }
  for (const [a, s] of free) {
    const now = cost(a, s.at)
    if (now) for (const p of s.options) if (now - cost(a, p) > best.gain) best = { gain: now - cost(a, p), s, p }
  }
  if (!best.s) break
  changes.push({ dose: best.p.dose, rel: best.p.rel, from: pills.indexOf(best.s.at), to: pills.indexOf(best.p) })
  best.s.at = best.p
  if (n === 10) writeFileSync('web/stock.json', JSON.stringify({ before: start, after: pct(stock()), changes: changes.map(c => [c.from, c.to]) }))
  if ([10, 20, 40].includes(n)) console.log(`  after ${n} changes: ${pct(stock())}%`)
}
let moved = true
while (moved) {
  moved = false
  for (const [a, s] of free) for (const p of s.options) if (cost(a, p) < cost(a, s.at)) { s.at = p; moved = true }
}
console.log(`  after every change that helps: ${pct(stock())}%  (${free.filter(([, s]) => s.at !== s.options[0]).length} medicines on another maker)`)
console.log(`\nlists too big to search fully: ${gaveUp}`)
