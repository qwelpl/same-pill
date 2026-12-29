import { flipped, misread, shapeClass } from './tell.js'

const WATER = /\b(ANHYDROUS|HEMIHYDRATE|MONOHYDRATE|DIHYDRATE|TRIHYDRATE|SESQUIHYDRATE)\b/g

// Water in the crystal doesn't change the medicine. A different salt might, so that stays.
const drug = p => p.dose.toUpperCase().replace(WATER, '').replace(/\s+/g, ' ').trim()

const squash = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9;\s]/g, '').split(/[;\s]+/).filter(Boolean).sort().join(' ')
const joined = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')

const alikeOnPaper = (a, b) => drug(a) === drug(b) && a.rel === b.rel && a.kind === b.kind
const codes = p => (p.te ?? '').split(',').filter(c => c.startsWith('A'))

const otherKind = (a, b) => a.rel !== 'IR' && !!a.like && !!b.like && a.like !== b.like

// FDA rates which products can replace each other. Two slow release pills with the
// same drug and strength can still be different, like 12 and 24 hour bupropion.
export function swappable(a, b) {
  if (a.ob && b.ob) {
    if (a.ob !== b.ob) return false
    if (a.app === b.app) return true
    if (codes(a).some(c => codes(b).includes(c))) return true
    return otherKind(a, b) ? false : null
  }
  if (!alikeOnPaper(a, b)) return false
  return a.rel === 'IR' ? true : null
}

// Only suggest a swap when FDA has rated both products.
export const rated = (a, b) => !!(a.ob && b.ob) && swappable(a, b) === true

export const sameMedicine = (a, b) => a === b || swappable(a, b) === true

const shelves = new WeakMap()

function shelf(pills) {
  if (!shelves.has(pills)) shelves.set(pills, Map.groupBy(pills, p => [...joined(p.imprint)].sort().join('')))
  return shelves.get(pills)
}

export function byStamp(stamp, pills) {
  if (!joined(stamp)) return []
  // Same letters in any order first, then the real comparison on that short list.
  const near = shelf(pills).get([...joined(stamp)].sort().join('')) ?? []
  const exact = near.filter(p => squash(p.imprint) === squash(stamp))
  // People type both sides in one go, or leave out the gaps.
  const loose = near.filter(p => joined(p.imprint) === joined(stamp) && !exact.includes(p))
  return [...exact, ...loose]
}

const marked = new WeakMap()

// Pills whose stamp has everything typed plus something more, as if only one side was read.
function fuller(stamp, pills) {
  const typed = squash(stamp).split(' ')
  if (!marked.has(pills)) {
    const m = new Map()
    for (const p of pills) for (const w of new Set(squash(p.imprint).split(' '))) m.has(w) ? m.get(w).push(p) : m.set(w, [p])
    marked.set(pills, m)
  }
  return (marked.get(pills).get(typed[0]) ?? []).filter(p => {
    const all = squash(p.imprint).split(' ')
    return all.length > typed.length && typed.every(m => all.includes(m))
  })
}

// Is the pill in your hand what the bottle says? Only "yes" when nothing else on record fits.
export function check(bottle, seen, pills) {
  let found = byStamp(seen.stamp, pills)
  const right = p => (!seen.color || p.color === seen.color) && (!seen.shape || shapeClass(p.shape) === shapeClass(seen.shape))
  const close = found.filter(right)
  const meds = list => list.filter((p, i) => list.findIndex(q => sameMedicine(p, q)) === i)

  const longer = fuller(seen.stamp, pills), more = longer.filter(right)
  // Half a stamp fits the bottle's medicine too, so ask for the rest before saying no.
  const half = longer.some(p => p.base === bottle.base)
  if (!found.length) {
    if (half) return { answer: 'unknown', reason: 'that is only part of a stamp', found: [], more: true }
    if (!more.length) return { answer: 'unknown', reason: 'no pill on record has this stamp', found }
    return { answer: 'no', reason: 'different medicine', found: meds(more) }
  }
  // Only the bottle's own medicine looks like this, and it has more on the back.
  if (!close.length && more.length && more.every(p => p.base === bottle.base))
    return { answer: 'unknown', reason: 'that is only part of a stamp', found: [], more: true }
  if (!close.length)
    return { answer: 'unknown', reason: 'the stamp is on record but not with this color and shape', found: meds(found) }
  // The bottle's own medicine has this stamp in another color or shape. One of those may be picked wrong, so it isn't a no.
  if (found.some(p => sameMedicine(p, bottle)) && ![...close, ...more].some(p => sameMedicine(p, bottle)))
    return { answer: 'unknown', reason: 'the stamp fits the bottle, but the color or shape does not', found: meds(found) }
  const maybe = [...close, ...more]
  if (!half && maybe.length > 1 && maybe.every(p => p.base !== bottle.base))
    return { answer: 'no', reason: 'different medicine', found: meds(maybe) }
  const all = meds(close)
  if (all.length > 1) return { answer: 'unknown', reason: 'more than one medicine has this look', found: all }
  if (close.some(p => p.clash)) return { answer: 'unknown', reason: 'more than one medicine has this look', found: all }
  // 894 is a full stamp on one pill and half of the stamp on another, and both are pink.
  // A yes has to wait until the person has looked at those and said no to each.
  const others = more.filter(p => !sameMedicine(p, close[0]) && !seen.ruledOut?.includes(p.imprint))
  if (others.length)
    return { answer: 'unknown', reason: 'some pills have this stamp and something more', found: meds(close), ask: others.filter((p, i) => others.findIndex(q => q.imprint === p.imprint && sameMedicine(p, q)) === i) }
  if (all[0] !== bottle && swappable(all[0], bottle) === null)
    return { answer: 'unknown', reason: 'same drug and strength, but FDA has not rated them as interchangeable', found: all }
  // Color and shape are easy to get wrong, so they never settle it alone when another medicine has the very same stamp.
  const same = found.filter(p => !close.includes(p) && swappable(p, bottle) === false)
  if (sameMedicine(all[0], bottle) && same.length && !seen.looked)
    return { answer: 'unknown', reason: 'another medicine has the same stamp', found: all, same: meds(same.sort((a, b) => unlike(a, close[0]) - unlike(b, close[0]))) }
  return sameMedicine(all[0], bottle)
    ? { answer: 'yes', reason: 'same medicine, strength and release', found: all, near: nearly(all[0], pills).filter(right) }
    : { answer: 'no', reason: why(all[0], bottle), found: all }
}

const unlike = (a, b) => (a.color !== b.color) + (shapeClass(a.shape) !== shapeClass(b.shape)) + Math.abs(a.mm - b.mm) / 4

// A stamp can be read with its parts in any order, or upside down.
function readings(imprint) {
  const parts = squash(imprint).split(' ').slice(0, 4)
  return [...new Set(readOrders(parts).map(o => o.join('')).flatMap(s => [s, flipped(s)]).filter(Boolean))]
}
const readOrders = parts => parts.length < 2 ? [parts] : parts.flatMap((p, i) => readOrders(parts.toSpliced(i, 1)).map(rest => [p, ...rest]))

// Other medicines this one would become if a single worn letter were misread.
const lengths = new WeakMap()
function nearly(pill, pills) {
  const key = p => p.color + joined(p.imprint).length
  if (!lengths.has(pills)) lengths.set(pills, Map.groupBy(pills, key))
  const out = lengths.get(pills).get(key(pill)).filter(p => shapeClass(p.shape) === shapeClass(pill.shape) && Math.abs(p.mm - pill.mm) <= 2 &&
    p.base !== pill.base && joined(p.imprint) !== joined(pill.imprint) && readings(p.imprint).some(r => r === joined(pill.imprint) || misread(r, joined(pill.imprint))))
    .sort((a, b) => (b.rx ?? 0) - (a.rx ?? 0))
  return out.filter((p, i) => out.findIndex(q => sameMedicine(p, q)) === i)
}

function why(a, b) {
  if (a.base !== b.base) return 'different medicine'
  if (a.rel !== b.rel) return 'released at a different speed'
  if (a.ob === b.ob && otherKind(a, b)) return `generic for ${a.like}, not ${b.like}`
  const form = p => p.ob?.split('|')[1]
  if (form(a) && form(b) && form(a) !== form(b)) return 'a different kind of tablet or capsule'
  if (a.kind !== b.kind) return 'one is a capsule and one is a tablet'
  const strength = p => p.dose.match(/[\d.]+ \w+(?:\/\w+)?/g)?.join()
  return strength(a) !== strength(b) ? 'different strength' : 'different salt of the same drug'
}
