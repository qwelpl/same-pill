// A pill the person describes themselves, like a shop vitamin that isn't in the records.
export function own({ name, color, second, shape, one, two, mm }) {
  const dose = name.match(/([\d.,]+)\s*(mg|mcg|g)\b/i)
  const amount = dose && +dose[1].replace(',', '')
  const unit = dose?.[2].toLowerCase()
  const said = (dose ? name.replace(dose[0], '') : name).replace(/\s+/g, ' ').trim() || name.trim()
  const imprint = [one, two].map(s => String(s ?? '').toUpperCase().replace(/;/g, ' ').trim()).filter(Boolean).join(';')
  const long = +mm
  const p = {
    own: { name, color, second, shape, one, two, mm }, name: said[0].toUpperCase() + said.slice(1), base: said.toUpperCase(),
    dose: amount ? `${said.toUpperCase()} ${amount} ${unit === 'mcg' ? 'ug' : unit}` : '',
    amounts: amount ? [amount] : [], brand: '', like: '', rel: 'IR', makers: ['typed in by hand'],
    color: [color, second].filter(Boolean).join(';'), shape, kind: shape === 'CAPSULE' ? 'C' : 'T',
    imprint, marks: imprint.toLowerCase().split(';'), score: 1, rx: 0,
    mm: long || (shape === 'ROUND' ? 9 : 14), anySize: !long
  }
  p.size = p.mm
  p.key = ['own', p.base, p.dose, imprint, p.color, shape, mm].join('|')
  return p
}
