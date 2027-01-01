import { alike } from './tell.js'
import { rated } from './same.js'
import { fixed, stuck } from './swap.js'

const size = p => ({ ...p, size: p.size ?? p.mm })
const known = new WeakMap()

// Do two pills look alike? Remembered, since the same pairs come up thousands of times.
// 2 is a look-alike. 1 is the same color and shape, but more than 2 mm apart in size.
function closeness(a, b) {
  if (!known.has(a)) known.set(a, new Map())
  const m = known.get(a)
  if (!m.has(b)) m.set(b, alike(size(a), size(b)) ? 2 : alike(size(a), size(b), 99) ? 1 : 0)
  return m.get(b)
}
export const twins = (a, b) => closeness(a, b) === 2
export const sameFace = (a, b) => closeness(a, b) > 0

export function clashes(list, same = twins) {
  let n = 0
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (same(list[i], list[j])) n++
  return n
}

// Everyone who makes this exact medicine, most used first. Makers under 2% are left out as hard to get.
export function makers(pill, pills) {
  const same = pills.filter(q => q.base === pill.base && q.rx > 0 && !q.repack && rated(pill, q)).sort((a, b) => b.rx - a.rx)
  const total = same.reduce((n, q) => n + q.rx, 0)
  const usual = same.filter(q => q.rx >= total * 0.02)
  return usual.length ? usual : [pill]
}

// choices[i] is what the pharmacy has for medicine i, in the order it would normally reach for them.
// before[i] is what the person had last time, if anything.
// Fewest look-alike pairs first, then as few pills as possible that change their look or maker, since a new
// look makes some people stop a medicine. Only then does it avoid pairs that differ just in size.
// Last, it looks for a mark for any pill that has none.
export function choose(choices, before = []) {
  const usual = choices.map((c, i) => c.includes(before[i]) ? before[i] : c[0])
  const free = choices.map((c, i) => fixed(c[0]) ? [usual[i]] : c)
  const own = (p, i) => (before[i] && !sameLook(p, before[i]) ? 100 : 0) + (before[i] && p !== before[i] ? 20 : 0) + choices[i].indexOf(p) / 100
  const pair = (a, b) => [0, 1, 1e4][closeness(a, b)]

  // Try every combination, but drop a branch as soon as it can't beat the best one so far.
  // Medicines with one choice go first, so a clash with them is counted early.
  const order = free.map((_, i) => i).sort((a, b) => free[a].length - free[b].length)
  const least = free.map((c, i) => Math.min(...c.map(p => own(p, i))))
  const rest = order.map((_, d) => order.slice(d).reduce((n, i) => n + least[i], 0)).concat(0)
  let best = usual, score = usual.reduce((n, p, i) => n + own(p, i) + usual.slice(0, i).reduce((m, q) => m + pair(p, q), 0), 0), steps = 0
  const list = []
  const go = (d, sum) => {
    if (sum + rest[d] >= score || steps++ > 3e5) return
    if (d === order.length) { score = sum; best = [...list]; return }
    const i = order[d]
    const next = free[i].map(p => [p, own(p, i) + order.slice(0, d).reduce((n, j) => n + pair(p, list[j]), 0)]).sort((a, b) => a[1] - b[1])
    for (const [p, c] of next) { list[i] = p; go(d + 1, sum + c) }
    list[i] = undefined
  }
  go(0, 0)
  // If a pill is left with no safe mark, see if one more change gives it one without adding a look-alike.
  best = [...best]
  for (let bad = stuck(best), pairsNow = clashes(best); bad;) {
    const better = free.flatMap((c, i) => c.filter(p => p !== best[i]).map(p => best.with(i, p)))
      .filter(l => clashes(l) <= pairsNow).map(l => [stuck(l), l]).sort((a, b) => a[0] - b[0])[0]
    if (!better || better[0] >= bad) break
    ;[bad, best] = better
    pairsNow = clashes(best)
  }
  return { usual, picks: best, exact: steps <= 3e5, steps }
}

const paint = p => String(p.color).split(';').sort().join()
export const sameLook = (a, b) => a === b || (paint(a) === paint(b) && a.shape === b.shape && Math.abs(a.mm - b.mm) <= 2)
