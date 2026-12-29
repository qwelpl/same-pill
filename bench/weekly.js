// How often do a weekly methotrexate and a daily folic acid look alike, over every mix of makers?
// Makers are weighted by how often Medicaid paid for each one in 2025.
import { unpack } from '../web/lib/records.js'
import { readFileSync } from 'node:fs'
import { alike, tell } from '../web/lib/tell.js'

const pills = unpack(JSON.parse(readFileSync('web/pills.json')))
const made = (base, dose) => pills.filter(p => p.base === base && p.dose.includes(dose) && p.rx > 0 && !p.repack)
const weekly = made('METHOTREXATE', '2.5 mg'), daily = made('FOLIC ACID', '1 mg')
const total = list => list.reduce((n, p) => n + p.rx, 0)
for (const p of [...weekly, ...daily]) console.log(p.base.padEnd(14), p.imprint.padEnd(8), p.color.padEnd(14), p.shape.padEnd(6), `${p.mm} mm`, p.makers[0])
for (const mm of [0, 1, 2]) {
  let same = 0, stuck = 0
  for (const a of weekly) for (const b of daily) if (alike(a, b, mm)) {
    const share = a.rx * b.rx / total(weekly) / total(daily)
    same += share
    if (!tell(a, [b]) || !tell(b, [a])) stuck += share
  }
  console.log(`within ${mm} mm: ${(100 * same).toFixed(1)}% of maker mixes look alike, ${(100 * stuck).toFixed(1)}% have no safe mark`)
}
