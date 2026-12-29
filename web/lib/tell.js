// Characters people mix up on a small, worn stamp.
const TWINS = ['0ODQCG', '1IL7', '5S', '8B', '2Z', '6G', 'UV', 'PR', 'EF', '38', '49']
const FLIP = { 0: '0', 1: '1', 2: '2', 5: '5', 6: '9', 8: '8', 9: '6', H: 'H', I: 'I', M: 'W', N: 'N', O: 'O', S: 'S', W: 'M', X: 'X', Z: 'Z' }

const TWIN_COST = 0.4

const bare = m => m.replace(/[^A-Z0-9]/g, '')
const stamped = imprint => String(imprint ?? '').toUpperCase().split(/[;\s]+/).filter(bare)

export const marks = imprint => [...new Set(stamped(imprint).map(bare))]

// Put back the dash or point the pill really has, so 2.5 is never shown as 25.
const asStamped = (mark, imprint) => stamped(imprint).find(m => bare(m) === mark)

export function flipped(mark) {
  let out = ''
  for (const c of mark) {
    if (!(c in FLIP)) return null
    out = FLIP[c] + out
  }
  return out
}

// Same stamp except for characters that are easy to misread, like ZD 15 and ZC 15.
// More than half the letters misread at once isn't worth a warning.
export function misread(a, b) {
  if (a === b || a.length !== b.length) return false
  const off = [...a].map((c, i) => [c, b[i]]).filter(([x, y]) => x !== y)
  return off.length <= Math.max(1, a.length >> 1) && off.every(([x, y]) => TWINS.some(t => t.includes(x) && t.includes(y)))
}

const swap = (a, b) => a === b ? 0 : TWINS.some(t => t.includes(a) && t.includes(b)) ? TWIN_COST : 1

export function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + swap(a[i - 1], b[j - 1]))
    row = next
  }
  return row[b.length]
}

// How hard it is to mistake `mark` for anything stamped on the other pill.
export function clearance(mark, imprint) {
  const ways = [mark, flipped(mark)].filter(Boolean)
  let best = Infinity
  for (const other of marks(imprint))
    for (const m of ways) {
      if (other.includes(m)) return 0
      best = Math.min(best, distance(m, other))
      // a worn stamp can hide the ends, so also compare against each same-length stretch
      for (let i = 0; i + m.length <= other.length; i++)
        best = Math.min(best, distance(m, other.slice(i, i + m.length)))
    }
  return best
}

const pairs = list => list.flatMap((a, i) => list.slice(i + 1).map(b => [a, b]))

// Fewest marks on `pill` that no pill in `others` shows. Null when the stamps can't settle it.
// Between marks that are hard to misread, take one that isn't on the rest of the list, then the one the
// fewest medicines carry. AN is on every pill its maker sells, so it stops working when another one is added.
export function tell(pill, others, rest = []) {
  const all = marks(pill.imprint)
  const elsewhere = new Set(rest.flatMap(p => marks(p.imprint)))
  const spread = set => Math.min(...set.map(m => pill.often?.[m] ?? 0))
  // A lone I or 1 can pass for a scratch, so it only counts next to another mark.
  // Records split stamps up. A real pill filed as U;L;7;5 says UL and 7.5, so none of those go alone.
  const split = [/^[A-Z]$/, /^\d$/].filter(one => all.filter(m => one.test(m)).length > 1)
  const alone = all.length > 1 ? all.filter(m => !/^[I1]$/.test(m) && !split.some(one => one.test(m))) : all
  for (const sets of [alone.map(m => [m]), pairs(all)]) {
    const scored = sets.map(set => ({
      marks: set,
      clearance: Math.min(...others.map(o => Math.max(...set.map(m => clearance(m, o.imprint)))))
    })).filter(s => s.clearance >= 1)
    if (scored.length) {
      const best = scored.sort((a, b) =>
        Math.min(b.clearance, 2) - Math.min(a.clearance, 2) ||
        a.marks.every(m => elsewhere.has(m)) - b.marks.every(m => elsewhere.has(m)) ||
        spread(a.marks) - spread(b.marks) || b.clearance - a.clearance || a.marks.join('').length - b.marks.join('').length)[0]
      return { ...best, close: best.clearance < 2, show: best.marks.map(m => asStamped(m, pill.imprint)) }
    }
  }
  return null
}

// A pill typed in without a size could be any size, so it never gets ruled out on size.
const closeSize = (a, b, mm) => !!(a.anySize || b.anySize) || Math.abs(parseFloat(a.size) - parseFloat(b.size)) <= mm

// Colors people take for each other in poor light. They don't count as look-alikes, but they are worth a warning.
const NEAR = ['YELLOW ORANGE', 'ORANGE PINK', 'ORANGE RED', 'PINK RED', 'PINK PURPLE', 'BLUE GREEN', 'BLUE PURPLE', 'BLUE TURQUOISE', 'GREEN TURQUOISE', 'YELLOW GREEN', 'ORANGE BROWN', 'RED BROWN', 'WHITE GRAY'].map(s => s.split(' '))
export const nearColor = (a, b, mm = 2) => !sameColor(a, b) &&
  colors(a).some(c => colors(b).some(d => NEAR.some(n => n.includes(c) && n.includes(d) && c !== d))) &&
  shapeClass(a.shape) === shapeClass(b.shape) && closeSize(a, b, mm)

const colors = p => String(p.color).toUpperCase().split(/;\s*/).sort()
// Two colors on a capsule are its two halves. On a tablet they usually mean a shade in between, so either one can match.
const sameColor = (a, b) => a.kind === 'T' && b.kind === 'T' ? colors(a).some(c => colors(b).includes(c)) : colors(a).join() === colors(b).join()

// Makers file the same long tablet as either one.
export const shapeClass = s => /^(OVAL|CAPSULE)$/i.test(s) ? 'LONG' : String(s).toUpperCase()

export const alike = (a, b, mm = 2) =>
  sameColor(a, b) &&
  shapeClass(a.shape) === shapeClass(b.shape) &&
  closeSize(a, b, mm)

export function lookalikes(pills, mm = 2) {
  return pills.map(p => {
    const others = pills.filter(o => o !== p && alike(p, o, mm))
    const cue = others.length ? tell(p, others, pills.filter(o => o !== p)) : null
    // The mark works against the look-alikes, but a pill that looks different may still carry it.
    const also = cue ? pills.filter(o => o !== p && !others.includes(o) && cue.marks.every(m => marks(o.imprint).includes(m))) : []
    return { pill: p, others, tell: cue, also }
  }).filter(x => x.others.length)
}
