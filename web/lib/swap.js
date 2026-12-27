import { alike } from './tell.js'
import { swappable } from './refill.js'

const size = p => ({ ...p, size: p.size ?? p.mm })
const clashes = list => {
  let n = 0
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (alike(size(list[i]), size(list[j]))) n++
  return n
}

// One request for the pharmacist: change this medicine to one of these makers. Fewest look-alikes wins,
// then the makers people are most often given, since those are the likeliest to be in stock.
export function oneRequest(list, pills, count = 3) {
  const now = clashes(list)
  if (!now) return null
  const options = []
  list.forEach((p, i) => {
    const same = pills.filter(q => q.rx > 0 && !q.repack && swappable(p, q) === true)
    const total = same.reduce((n, q) => n + q.rx, 0)
    const good = same.filter(q => q.rx >= total * 0.02).map(q => ({ pill: q, share: q.rx / total, left: clashes(list.with(i, q)) }))
    const left = Math.min(...good.map(g => g.left))
    if (left < now) {
      const makers = good.filter(g => g.left === left).sort((a, b) => b.share - a.share)
      options.push({ from: p, left, makers: makers.slice(0, count), share: makers.slice(0, count).reduce((n, g) => n + g.share, 0) })
    }
  })
  options.sort((a, b) => a.left - b.left || b.share - a.share)
  return { now, best: options[0] ?? null }
}
