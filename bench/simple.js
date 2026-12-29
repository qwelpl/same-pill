// Is this more than a lookup? Swap the two solvers for the obvious simple rule and count what goes wrong.
// usage: node bench/simple.js <lists>
import { unpack } from '../web/lib/records.js'
import { readFileSync } from 'node:fs'
import { clearance, lookalikes, marks } from '../web/lib/tell.js'
import { fixed } from '../web/lib/swap.js'
import { choose, clashes, makers } from '../web/lib/shelf.js'

const pills = unpack(JSON.parse(readFileSync('web/pills.json'))).map(p => ({ ...p, size: p.mm }))
const lists = JSON.parse(readFileSync(process.argv[2]))
const pct = (a, b) => `${(100 * a / b).toFixed(1)}%`

// Simple rule for home: tell people to look for the first thing stamped on each pill.
// A mark is bad if the other pill has it too, reads the same upside down, or is one easily misread letter away.
const n = { pills: 0, shared: 0, close: 0, moved: 0, safe: 0 }
const memo = new Map()
const clear = (m, o) => { const k = m + '|' + o; if (!memo.has(k)) memo.set(k, clearance(m, o)); return memo.get(k) }
for (const d of lists) for (const f of lookalikes(d.pills.map(i => pills[i]))) {
  const first = marks(f.pill.imprint)[0]
  if (!first) continue
  n.pills += d.w
  const least = Math.min(...f.others.map(o => clear(first, o.imprint)))
  if (least === 0) n.shared += d.w
  else if (least < 1) n.close += d.w
  if (f.tell) n.safe += d.w
}
console.log('look for the first mark on the pill')
console.log(`  the other pill has it too, either way up: ${pct(n.shared, n.pills)}`)
console.log(`  one easily misread letter away: ${pct(n.close, n.pills)}`)
console.log(`the solver finds a mark with neither problem: ${pct(n.safe, n.pills)}`)

// Simple rules for the pharmacy: choose each medicine alone, without looking at the rest of the list.
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const all = new Map(), options = i => all.get(i) ?? all.set(i, makers(pills[i], pills)).get(i)
function shelf(left, k, rand) {
  left = [...left]
  const out = []
  while (out.length < k && left.length) {
    let x = rand() * left.reduce((s, p) => s + p.rx, 0), i = 0
    while (i < left.length - 1 && (x -= left[i].rx) > 0) i++
    out.push(...left.splice(i, 1))
  }
  return out.sort((a, b) => b.rx - a.rx)
}
const hit = {}
let w = 0
for (const seed of [1, 2, 3, 4, 5]) {
  const rand = random(seed)
  for (const d of lists) {
    const have = d.pills.map(i => shelf(options(i), 2, rand)), before = d.pills.map(i => pills[i])
    w += d.w
    const add = (name, list) => { hit[name] = (hit[name] ?? 0) + d.w * !!clashes(list) }
    add('most common maker', have.map(h => h[0]))
    // Every method leaves the same medicines alone.
    const free = have.map((h, i) => fixed(before[i]) ? [h.includes(before[i]) ? before[i] : h[0]] : h)
    add('any color but white, if there is one', free.map(h => h.find(p => p.color !== 'WHITE') ?? h[0]))
    // One pass down the list, each pick avoiding the ones before it.
    const pass = []
    for (const h of free) pass.push(h.reduce((a, b) => clashes([...pass, b]) < clashes([...pass, a]) ? b : a))
    add('one at a time, avoiding the pills already picked', pass)
    // Keep going down the list until no single change helps.
    const again = free.map(h => h[0])
    for (let better = true; better;) {
      better = false
      for (let i = 0; i < again.length; i++) for (const p of free[i]) {
        const next = again.with(i, p)
        if (clashes(next) < clashes(again)) { again[i] = p; better = true }
      }
    }
    add('one at a time, over and over until nothing helps', again)
    add('Same Pill, the whole list at once', choose(have, before).picks)
  }
}
console.log('\ntwo makers in stock, people with look-alikes')
for (const [k, v] of Object.entries(hit)) console.log('  ' + k.padEnd(50), pct(v, w))
