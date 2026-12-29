// Shop folic acid next to weekly methotrexate, typed in by hand the way a person would.
// The three pills are every non-prescription, folic acid only tablet on DailyMed on 2026-12-28.
import { readFileSync } from 'node:fs'
import { own } from '../web/lib/own.js'
import { unpack } from '../web/lib/records.js'
import { alike, tell } from '../web/lib/tell.js'

const shop = [
  ['Marlex 400 mcg', { name: 'Folic acid 400 mcg', color: 'YELLOW', shape: 'ROUND', one: 'F4', mm: 9 }],
  ['Marlex 800 mcg', { name: 'Folic acid 800 mcg', color: 'YELLOW', shape: 'ROUND', one: 'F8', mm: 9 }],
  ['Trivia 400 mcg', { name: 'Folic acid 400 mcg', color: 'YELLOW', shape: 'ROUND', mm: 5 }]
]
const weekly = unpack(JSON.parse(readFileSync('web/pills.json')))
  .filter(p => p.base === 'METHOTREXATE' && p.dose.includes('2.5 mg') && p.rx > 0 && !p.repack)
const all = weekly.reduce((n, p) => n + p.rx, 0)
const pct = n => `${(100 * n / all).toFixed(1)}%`

// Second check, sharing no code with the solver: the plain letters, right way up or upside down.
const turned = s => [...s].reverse().map(c => ({ 6: '9', 9: '6', M: 'W', W: 'M' })[c] ?? c).join('')
for (const [maker, typed] of shop) {
  const vitamin = own(typed)
  for (const mm of [2, 1]) {
    let same = 0, marked = 0, vitaminMarked = 0, wrong = 0
    for (const m of weekly) if (alike(m, vitamin, mm)) {
      const cue = tell(m, [vitamin])
      same += m.rx
      if (cue) marked += m.rx
      if (tell(vitamin, [m])) vitaminMarked += m.rx
      const stamp = (typed.one ?? '').replace(/\W/g, '')
      if (cue && cue.marks.every(k => stamp.includes(k) || stamp.includes(turned(k)))) wrong++
    }
    console.log(`${maker}, stamp ${typed.one ?? 'none'}, ${typed.mm} mm, within ${mm} mm: ${pct(same)} look alike, ${pct(marked)} mark the methotrexate, ${pct(vitaminMarked)} mark the vitamin, ${wrong} marks on both`)
  }
}
