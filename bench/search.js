// How much of the search for makers gets skipped, and does it still find the best answer?
import { readFileSync } from 'node:fs'
import { unpack } from '../web/lib/records.js'
import { choose, clashes, makers } from '../web/lib/shelf.js'
import { distance, lookalikes } from '../web/lib/tell.js'

const pills = unpack(JSON.parse(readFileSync('web/pills.json')))
const common = [...Map.groupBy(pills.filter(p => p.rx > 0 && !p.repack), p => p.dose + p.rel)].map(([, g]) => g.sort((a, b) => b.rx - a.rx)[0]).sort((a, b) => b.rx - a.rx)
const seen = new Set(), first = common.filter(p => makers(p, pills).length > 1 && !seen.has(p.base) && seen.add(p.base))

for (const n of [4, 6, 8, 10]) {
  const list = first.slice(0, n), have = list.map(p => makers(p, pills))
  const ways = have.reduce((n, h) => n * h.length, 1)
  const { usual, picks, steps, exact } = choose(have)
  console.log(`${n} most common medicines: ${ways.toLocaleString()} mixes of makers, ${steps.toLocaleString()} steps, look-alike pairs ${clashes(usual)} to ${clashes(picks)}${exact ? '' : ', gave up early'}`)
  if (ways < 1e6) {
    let least = Infinity
    const every = (i, out) => { if (i === n) least = Math.min(least, clashes(out)); else for (const p of have[i]) every(i + 1, [...out, p]) }
    every(0, [])
    console.log(`   trying every mix finds ${least} at best`)
  }
}
console.log('C7 to C3', distance('C7', 'C3'), ' O10 to 010', distance('O10', '010'), ' ZD15 to ZC15', distance('ZD15', 'ZC15'))
