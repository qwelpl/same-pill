// Score the refill exam in bench/exam.json, for this tool, its older versions and five simpler methods.
// usage: node bench/exam.js [folder for the wrong answers]
import { unpack } from '../web/lib/records.js'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { check } from '../web/lib/refill.js'

const pills = unpack(JSON.parse(readFileSync('web/pills.json')))
const cases = JSON.parse(readFileSync('bench/exam.json'))
const flat = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
const long = s => /^(OVAL|CAPSULE)$/.test(s) ? 'LONG' : s

async function version(commit) {
  const dir = mkdtempSync(join(tmpdir(), 'same-pill-'))
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', commit], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n')
  for (const f of files.filter(f => /(src|lib)\/\w+\.js$/.test(f)))
    writeFileSync(join(dir, f.split('/').pop()), execFileSync('git', ['show', `${commit}:${f}`]))
  return (await import(join(dir, 'refill.js'))).check
}

function edits(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]))
    row = next
  }
  return row.at(-1)
}
const stamps = Map.groupBy(pills.filter(p => p.imprint), p => flat(p.imprint))
const nearest = new Map()
function closest(stamp) {
  if (nearest.has(stamp)) return nearest.get(stamp)
  let best = -1, out = []
  for (const s of stamps.keys()) {
    const most = Math.max(s.length, stamp.length)
    if (1 - Math.abs(s.length - stamp.length) / most < best) continue
    const like = 1 - edits(s, stamp) / most
    if (like > best) { best = like; out = [s] } else if (like === best) out.push(s)
  }
  nearest.set(stamp, out)
  return out
}
const label = p => p.dose + p.rel
const named = (list, bottle) => list.some(p => label(p) === label(bottle)) ? 'yes' : 'no'

const sameLook = ([stamp, color, shape]) => (stamps.get(flat(stamp)) ?? []).filter(p => p.color === color && long(p.shape) === long(shape))

const tool = f => (bottle, [stamp, color, shape]) => f(bottle, { stamp, color, shape }, pills)
const methods = {
  'exact stamp': (bottle, [stamp]) => ({ answer: stamps.has(flat(stamp)) ? named(stamps.get(flat(stamp)), bottle) : 'unknown' }),
  'stamp, color and shape': (bottle, hand) => { const m = sameLook(hand); return { answer: m.length ? named(m, bottle) : 'unknown' } },
  'stamp, color and shape, if all matches agree': (bottle, hand) => {
    const m = sameLook(hand), right = m.filter(p => label(p) === label(bottle)).length
    return { answer: !m.length || right && right < m.length ? 'unknown' : right ? 'yes' : 'no' }
  },
  'color, shape and size': (bottle, [, color, shape], hand) => ({ answer: color === bottle.color && long(shape) === long(bottle.shape) && Math.abs(hand.mm - bottle.mm) <= 2 ? 'yes' : 'no' }),
  'closest stamp': (bottle, [stamp]) => ({ answer: named(closest(flat(stamp)).flatMap(s => stamps.get(s)), bottle) }),
  'Same Pill': tool(check)
}

// The older versions come out of the git history, which a zip download doesn't have.
try {
  const [first, second] = [await version('52a0965'), await version('1c2264c')]
  Object.assign(methods, { 'Same Pill, first version': tool(first), 'Same Pill, before the last review': tool(second) })
} catch { console.log('no git history here, so the older versions are skipped\n') }

// 95% interval for a share, Wilson's method.
function range(k, n) {
  const z = 1.96, p = k / n, mid = p + z * z / (2 * n), half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
  return [mid - half, mid + half].map(x => Math.max(0, 100 * x / (1 + z * z / n)))
}
const show = (k, n) => `${k} of ${n}, ${(100 * k / n).toFixed(1)}% (${range(k, n).map(x => x.toFixed(1)).join(' to ')})`

// Someone who does what the page asks: turns the pill over, compares it with each picture and answers honestly.
function secondLook(bottle, hand, typed, r) {
  const seen = { stamp: typed[0], color: typed[1], shape: typed[2] }
  for (let i = 0; i < 3 && r.answer === 'unknown'; i++) {
    if (r.more) seen.stamp = hand.imprint
    else if (r.ask) {
      if (r.ask.some(p => p.imprint === hand.imprint)) return { answer: 'no', reason: 'they found it among the pictures' }
      seen.ruledOut = r.ask.map(p => p.imprint)
    } else if (r.same && hand.color === r.found[0].color && long(hand.shape) === long(r.found[0].shape)) seen.looked = true
    else break
    r = check(bottle, seen, pills)
  }
  return r
}

const wrong = []
const right = c => c.is === c.got
for (const [name, ask] of Object.entries(methods)) {
  console.log('\n## ' + name)
  for (const how of ['as printed', 'one side only', 'one letter wrong', 'color a shade off']) {
    const n = { good: 0, bad: 0, falseYes: 0, falseNo: 0, refer: 0, again: 0, honestYes: 0, honestFalse: 0, stillRefer: 0 }
    for (const c of cases) {
      const typed = c.typed[how]
      if (!typed) continue
      const bottle = pills[c.bottle], hand = pills[c.hand], r = ask(bottle, typed, hand)
      right(c) ? n.good++ : n.bad++
      if (r.answer === 'unknown') { n.refer++; if (r.more || r.ask || r.same) n.again++ }
      const miss = right(c) ? r.answer === 'no' : r.answer === 'yes'
      if (miss) right(c) ? n.falseNo++ : n.falseYes++
      if (miss && name === 'Same Pill') wrong.push({ how, kind: c.kind, said: r.answer, bottle: `${bottle.dose} ${bottle.rel} ${bottle.imprint}`, hand: `${hand.dose} ${hand.rel} ${hand.imprint}`, is: c.is, got: c.got, typed })
      if (name === 'Same Pill') {
        const s = secondLook(bottle, hand, typed, r)
        if (s.answer === 'unknown') n.stillRefer++
        if (s.answer === 'yes') right(c) ? n.honestYes++ : n.honestFalse++
      }
    }
    console.log(how)
    console.log('  wrong pill, said yes   ', show(n.falseYes, n.bad))
    console.log('  right pill, said no    ', show(n.falseNo, n.good))
    console.log('  no answer yet          ', show(n.refer, n.good + n.bad), name === 'Same Pill' ? `, ${n.again} of them asked to look again` : '')
    if (name === 'Same Pill') console.log(`  after looking again     wrong yes ${show(n.honestFalse, n.bad)}, right pills with a yes ${show(n.honestYes, n.good)}, sent to the pharmacist ${show(n.stillRefer, n.good + n.bad)}`)
  }
}
if (process.argv[2]) writeFileSync(join(process.argv[2], 'exam-wrong.json'), JSON.stringify(wrong, null, 1))
