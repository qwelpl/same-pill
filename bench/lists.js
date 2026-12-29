import { unpack } from '../web/lib/records.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { lookalikes } from '../web/lib/tell.js'

const pills = unpack(JSON.parse(readFileSync('web/pills.json')))
const draws = JSON.parse(readFileSync(process.argv[2]))
let w = 0, clash = 0, asked = 0, told = 0
const cues = new Map()
for (const d of draws) {
  const list = d.pills.map(i => ({ ...pills[i], i, size: pills[i].mm }))
  const found = lookalikes(list)
  w += d.w
  if (found.length) clash += d.w
  for (const f of found) {
    asked += d.w
    if (f.tell) told += d.w
    const others = f.others.map(o => o.i).sort((a, b) => a - b)
    cues.set(f.pill.i + '|' + others, { pill: f.pill.i, others, marks: f.tell?.show ?? null })
  }
}
console.log('lists with look-alikes', (clash / w).toFixed(3), ' pills given a mark', (told / asked).toFixed(4), ' distinct cases', cues.size)
writeFileSync(process.argv[3], JSON.stringify([...cues.values()]))
