// Which records are the same medicine, and which pills carry a stamp.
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
