const PAINT = {
  WHITE: '#f4f2ea', YELLOW: '#f6dc78', PINK: '#efb3ba', ORANGE: '#f0a35c', BLUE: '#8fbbe0', GREEN: '#a3cc9c', BROWN: '#c99a74',
  RED: '#d0665a', PURPLE: '#b79ad0', GRAY: '#bfc3c4', TURQUOISE: '#7fcac6', BLACK: '#4a4a4a'
}
const clean = s => s.replace(/UPARROWHEAD/g, '▲').replace(/[<>&"]/g, '')
let id = 0

const PEN = '#d3180f'
// Half the height of a capital in Helvetica. Safari ignores dominant-baseline on a group, so letters are centered by hand.
const CAP = 0.36
const wide = m => [...clean(m)].reduce((n, c) => n + (/\d/.test(c) ? 0.56 : /[I.\-/]/.test(c) ? 0.3 : /[MW]/.test(c) ? 0.9 : 0.71), 0)
const mix = (hex, to, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + parseInt(to.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')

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

// Pressed-in letters, and a red ring that clears the corners of every letter.
function text(mark, x, y, w, h, ink, ring) {
  const size = Math.min(h * 0.56, w / (wide(mark) + 0.5))
  const at = (dx, dy, fill) => `<text x="${(x + dx * size).toFixed(2)}" y="${(y + (CAP + dy) * size).toFixed(2)}" font-size="${size.toFixed(2)}" text-anchor="middle" fill="${fill}">${clean(mark)}</text>`
  return at(0.035, 0.04, '#fff') + at(0, 0, ink) +
    (ring ? `<ellipse class="pen" pathLength="100" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${((wide(mark) * 0.62 + 0.2) * size).toFixed(2)}" ry="${(size * 0.72).toFixed(2)}" fill="none" stroke="${PEN}" stroke-width="${Math.min(0.3, size * 0.12).toFixed(2)}"/>` : '')
}

// data/sides.py reads which side each mark is on where the label says so. Elsewhere a scored pill gets one face and an unscored one gets two.
function faces(p) {
  const parts = p.imprint.split(';').filter(Boolean)
  if (p.sides?.includes('|')) return p.sides.split('|').map(f => ({ parts: f.split(';'), split: f.includes(';') && p.score === 2 }))
  if (p.sides === 'flat') return [{ parts }]
  if (p.sides === 'two') return parts.map(m => ({ parts: [m] }))
  if (parts.length === 2 && p.score === 2) return [{ parts, split: true }]
  if (p.sides === 'one') return [{ parts }]
  if (parts.length === 2) return parts.map(m => ({ parts: [m] }))
  return [{ parts }]
}

// One unit is a millimeter, so two pills drawn at the same scale keep their real sizes.
export function draw(p, { circle = [], scale = 12 } = {}) {
  // Letters typed with a space, such as I G, are two marks drawn as one.
  const ringed = m => circle.includes(m) || m.split(' ').every(w => circle.includes(w))
  const o = outline(p), all = faces(p), gap = 1.1, pad = 0.6, under = 1
  const W = o.w * all.length + gap * (all.length - 1) + pad * 2, H = o.h + pad + under
  let [one, two] = p.color.split(';').map(c => PAINT[c] ?? '#eeeeee')
  if (two && p.kind !== 'C') { one = mix(one, two, 0.5); two = null }
  const k = 'p' + ++id
  const ink = one === PAINT.BLACK ? '#e8e8e8' : mix(one, '#1d1a10', 0.68), rim = mix(one, '#3a2f14', 0.32)
  const long = o.w > o.h * 1.5
  const body = all.map((f, i) => {
    const n = f.parts.length, across = long && n > 1
    const letters = f.parts.map((m, j) => across
      ? text(m, o.w * (0.09 + 0.82 * (j + 0.5) / n), o.h / 2, o.w * 0.78 / n, o.h * 0.8, ink, ringed(m))
      : text(m, o.w / 2, o.h * (n > 1 ? 0.12 + 0.76 * (j + 0.5) / n : 0.5), o.w * (n > 1 ? 0.66 : 0.76), o.h * (n > 1 ? 0.84 / n : 0.62), ink, ringed(m))).join('')
    const line = f.split ? (long ? `M${o.w / 2} ${o.h * 0.04}V${o.h * 0.96}` : `M${o.w * 0.03} ${o.h / 2}H${o.w * 0.97}`) : ''
    return `<g transform="translate(${(pad + i * (o.w + gap)).toFixed(2)} ${pad * 0.5})">
      <g fill="#04202f" opacity=".38" filter="url(#${k}s)" transform="translate(.35 .5)">${o.d}</g>
      <g fill="${rim}" transform="translate(0 .24)">${o.d}</g>
      <clipPath id="${k}c${i}">${o.d}</clipPath>
      <g clip-path="url(#${k}c${i})"><g fill="${one}">${o.d}</g>
      ${two ? `<rect x="${o.w / 2}" width="${o.w / 2}" height="${o.h}" fill="${two}"/>` : ''}
      <g fill="url(#${k}g)">${o.d}</g>
      <g fill="none" stroke="#fff" stroke-opacity=".38" stroke-width=".34">${o.d}</g>
      ${line ? `<path d="${line}" stroke="${ink}" stroke-opacity=".6" stroke-width=".16"/><path d="${line}" transform="translate(${long ? '.13 0' : '0 .13'})" stroke="#fff" stroke-width=".1"/>` : ''}</g>
      ${letters}</g>`
  }).join('')
  const label = `${p.color.toLowerCase().replace(';', ' and ')} ${p.shape.toLowerCase()}, ${p.mm} mm, stamped ${p.imprint.replaceAll(';', ' ') || 'with nothing on record'}`
  return `<svg role="img" aria-label="${clean(label)}" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}" style="width:calc(${W.toFixed(2)} * var(--mm, ${scale.toFixed(2)}px))" font-family="Helvetica,Arial,sans-serif" font-weight="700">
    <defs><radialGradient id="${k}g" cx=".34" cy=".24" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${mix(one, '#3a2f14', 0.5)}" stop-opacity=".42"/></radialGradient>
    <filter id="${k}s" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation=".3"/></filter></defs>${body}</svg>`
}
