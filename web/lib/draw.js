const PAINT = {
  WHITE: '#f7f6f1', YELLOW: '#f3dc7c', PINK: '#efb7bd', ORANGE: '#efa765', BLUE: '#8db7d9', GREEN: '#a6cba0', BROWN: '#c79c7a',
  RED: '#cf6a5f', PURPLE: '#b59acb', GRAY: '#bfc3c4', TURQUOISE: '#7fcac6', BLACK: '#4a4a4a'
}
const clean = s => s.replace(/UPARROWHEAD/g, '▲').replace(/[<>&"]/g, '')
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
  const at = `font-size="${size.toFixed(2)}" text-anchor="middle" dominant-baseline="central"`
  return `<text x="${(+x + size * 0.03).toFixed(2)}" y="${(+y + size * 0.03).toFixed(2)}" ${at} fill="#fff">${clean(mark)}</text><text x="${x}" y="${y}" font-size="${size.toFixed(2)}" text-anchor="middle" dominant-baseline="central">${clean(mark)}</text>${ring}`
}

// data/sides.py reads which side each mark is on where the label says so. Elsewhere a scored pill gets one face and an unscored one gets two.
function faces(p) {
  const parts = p.imprint.split(';').filter(Boolean)
  if (p.sides === 'two') return parts.map(m => ({ parts: [m] }))
  if (parts.length === 2 && p.score === 2) return [{ parts, split: true }]
  if (p.sides === 'one') return [{ parts }]
  if (parts.length === 2) return parts.map(m => ({ parts: [m] }))
  return [{ parts }]
}

export function draw(p, { circle = [], scale = 12 } = {}) {
  const o = outline(p), all = faces(p), gap = 1.1, pad = 0.7
  const W = o.w * all.length + gap * (all.length - 1) + pad * 2, H = o.h + pad * 2
  const [one, two] = p.color.split(';'), glow = 'g' + ++id
  const body = all.map((f, i) => {
    const key = 'c' + ++id, n = f.parts.length
    const across = f.split || (n > 1 && o.w > o.h * 1.5)
    const letters = f.parts.map((m, k) => across
      ? text(m, o.w * (k + 0.5) / n * 0.86 + o.w * 0.07, o.h / 2, o.w * 0.8 / n, o.h * 0.86, circle.includes(m))
      : text(m, o.w / 2, o.h * (0.14 + 0.72 * (k + 0.5) / n), o.w * 0.74, o.h * 0.8 / n, circle.includes(m))).join('')
    return `<g transform="translate(${pad + i * (o.w + gap)} ${pad})"><clipPath id="${key}">${o.d}</clipPath>
      <g transform="translate(0 .28)" fill="#8f8c80">${o.d}</g>
      <g fill="${PAINT[one] ?? '#eee'}">${o.d}</g>
      ${two ? `<rect x="${o.w / 2}" width="${o.w / 2}" height="${o.h}" fill="${PAINT[two] ?? '#eee'}" clip-path="url(#${key})"/>` : ''}
      <g fill="url(#${glow})" stroke="#14212b" stroke-opacity=".55" stroke-width=".1">${o.d}</g>
      ${f.split ? `<path d="M${o.w / 2} ${o.h * 0.04}V${o.h * 0.96}" stroke="#14212b" stroke-width=".14"/>` : ''}
      ${letters}</g>`
  }).join('')
  const label = `${p.color.toLowerCase().replace(';', ' and ')} ${p.shape.toLowerCase()}, ${p.mm} mm, stamped ${p.imprint.replaceAll(';', ' ') || 'with nothing on record'}`
  return `<svg role="img" aria-label="${clean(label)}" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}" style="height:auto;width:${(W * scale).toFixed(0)}px" font-family="Helvetica,Arial,sans-serif" font-weight="600" fill="#14212b"><radialGradient id="${glow}" cx=".36" cy=".26" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a5030" stop-opacity=".28"/></radialGradient>${body}</svg>`
}

// A bigger, shaded pill with pressed-in letters, for the opening screen.
// line is 'down' for a score between two marks side by side, 'across' for one above the other.
export function closeUp(p, mark, { circle = false, line = '' } = {}) {
  const r = 50, k = 'u' + ++id, base = PAINT[p.color] ?? '#eee'
  const marks = [mark].flat(), n = marks.length, long = Math.max(...marks.map(m => m.length))
  const size = Math.min(n > 1 ? 28 : 34, (n > 1 && line === 'down' ? 36 : 78) / (long * 0.62))
  const spot = i => n === 1 ? [50, 50] : line === 'down' ? [27 + 46 * i, 50] : [50, 30 + 40 * i]
  const ring = [marks].flat().map((m, i) => circle === true || circle === m ? [m, ...spot(i)] : null).filter(Boolean)
  return `<svg viewBox="-8 -8 116 122" font-family="Helvetica,Arial,sans-serif" font-weight="600" aria-hidden="true">
    <defs>
      <radialGradient id="${k}a" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${p.color === 'WHITE' ? '#c9c6ba' : base}"/></radialGradient>
      <filter id="${k}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    <ellipse cx="54" cy="58" rx="50" ry="49" fill="#0b2433" opacity=".45" filter="url(#${k}b)"/>
    <circle cx="${r}" cy="${r}" r="${r}" fill="#bdbaae"/>
    <circle cx="${r}" cy="${r - 1.2}" r="${r - 1.2}" fill="url(#${k}a)"/>
    <circle cx="${r}" cy="${r - 1}" r="${r - 6}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>
    ${line === 'down' ? '<path d="M50 7V92" stroke="#a9a699" stroke-width="1.6"/><path d="M51.3 7V92" stroke="#fff" stroke-width="1"/>' : line === 'across' ? '<path d="M7 50H93" stroke="#a9a699" stroke-width="1.6"/><path d="M7 51.3H93" stroke="#fff" stroke-width="1"/>' : ''}
    <g font-size="${size.toFixed(1)}" text-anchor="middle" dominant-baseline="central">
      ${marks.map((m, i) => { const [x, y] = spot(i); return `<text x="${x + 1}" y="${y + 1}" fill="#fff">${clean(m)}</text><text x="${x}" y="${y}" fill="#5f5c53">${clean(m)}</text>` }).join('')}
    </g>
    ${ring.map(([m, x, y]) => `<ellipse class="pen" pathLength="100" cx="${x}" cy="${y}" rx="${(m.length * size * 0.33 + 6).toFixed(1)}" ry="${(size * 0.72).toFixed(1)}" fill="none" stroke="#c8231c" stroke-width="3.4" stroke-linecap="round" transform="rotate(-5 ${x} ${y})"/>`).join('')}
  </svg>`
}
