const PAINT = {
  WHITE: '#f7f6f1', YELLOW: '#f3dc7c', PINK: '#efb7bd', ORANGE: '#efa765', BLUE: '#8db7d9', GREEN: '#a6cba0', BROWN: '#c79c7a',
  RED: '#cf6a5f', PURPLE: '#b59acb', GRAY: '#bfc3c4', TURQUOISE: '#7fcac6', BLACK: '#4a4a4a'
}
const clean = s => s.replace(/[<>&"]/g, '')
let id = 0

function outline(p) {
  const w = p.mm
  if (p.shape === 'ROUND') return { w, h: w, d: `<circle cx="${w / 2}" cy="${w / 2}" r="${w / 2}"/>` }
  const h = p.shape === 'OVAL' ? w * 0.52 : p.shape === 'CAPSULE' || p.shape === 'BULLET' ? w * 0.38 : /RECT|TRAP/.test(p.shape) ? w * 0.5 : w
  if (p.shape === 'OVAL') return { w, h, d: `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}"/>` }
  if (p.shape === 'CAPSULE' || p.shape === 'BULLET') return { w, h, d: `<rect width="${w}" height="${h}" rx="${h / 2}"/>` }
  const sides = { TRIANGLE: 3, DIAMOND: 4, PENTAGON: 5, HEXAGON: 6, OCTAGON: 8 }[p.shape]
  if (!sides) return { w, h, d: `<rect width="${w}" height="${h}" rx="${w * 0.08}"/>` }
  const at = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / sides; return [w / 2 + w / 2 * Math.cos(a), w / 2 + w / 2 * Math.sin(a)].map(n => n.toFixed(2)) }
  return { w, h: w, d: `<polygon points="${Array.from({ length: sides }, (_, i) => at(i)).join(' ')}"/>` }
}

function text(mark, x, y, w, h, red) {
  const size = Math.min(h * 0.6, w / (Math.max(mark.length, 1.7) * 0.64))
  const ring = red ? `<ellipse cx="${x}" cy="${y}" rx="${Math.max(mark.length * size * 0.36, size * 0.5) + 0.35}" ry="${size * 0.6 + 0.2}" fill="none" stroke="#c8231c" stroke-width=".34"/>` : ''
  return `<text x="${x}" y="${y}" font-size="${size.toFixed(2)}" text-anchor="middle" dominant-baseline="central">${clean(mark)}</text>${ring}`
}

// Records list the marks but not where they sit, so a scored pill gets one face and an unscored one gets two.
function faces(p) {
  const parts = p.imprint.split(';').filter(Boolean)
  if (parts.length === 2 && p.score === 2) return [{ parts, split: true }]
  if (parts.length === 2) return parts.map(m => ({ parts: [m] }))
  return [{ parts }]
}

export function draw(p, { circle = [], scale = 12 } = {}) {
  const o = outline(p), all = faces(p), gap = 1.1, pad = 0.7
  const W = o.w * all.length + gap * (all.length - 1) + pad * 2, H = o.h + pad * 2
  const [one, two] = p.color.split(';')
  const body = all.map((f, i) => {
    const key = 'c' + ++id, n = f.parts.length
    const across = f.split || (n > 1 && o.w > o.h * 1.5)
    const letters = f.parts.map((m, k) => across
      ? text(m, o.w * (k + 0.5) / n * 0.86 + o.w * 0.07, o.h / 2, o.w * 0.8 / n, o.h * 0.86, circle.includes(m))
      : text(m, o.w / 2, o.h * (0.14 + 0.72 * (k + 0.5) / n), o.w * 0.74, o.h * 0.8 / n, circle.includes(m))).join('')
    return `<g transform="translate(${pad + i * (o.w + gap)} ${pad})"><clipPath id="${key}">${o.d}</clipPath>
      <g fill="${PAINT[one] ?? '#eee'}" stroke="#14212b" stroke-width=".16">${o.d}</g>
      ${two ? `<rect x="${o.w / 2}" width="${o.w / 2}" height="${o.h}" fill="${PAINT[two] ?? '#eee'}" clip-path="url(#${key})"/><g fill="none" stroke="#14212b" stroke-width=".16">${o.d}</g>` : ''}
      ${f.split ? `<path d="M${o.w / 2} ${o.h * 0.04}V${o.h * 0.96}" stroke="#14212b" stroke-width=".14"/>` : ''}
      ${letters}</g>`
  }).join('')
  const label = `${p.color.toLowerCase().replace(';', ' and ')} ${p.shape.toLowerCase()}, ${p.mm} mm, stamped ${p.imprint.replaceAll(';', ' ') || 'with nothing on record'}`
  return `<svg role="img" aria-label="${clean(label)}" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}" style="height:auto;width:${(W * scale).toFixed(0)}px" font-family="Helvetica,Arial,sans-serif" font-weight="600" fill="#14212b">${body}</svg>`
}
