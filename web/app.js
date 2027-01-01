import { distance, lookalikes, nearColor } from './lib/tell.js'
import { byStamp, sameMedicine } from './lib/same.js'
import { fixed, OPIOID, oneRequest } from './lib/swap.js'
import { choose, clashes, makers, sameFace, twins } from './lib/shelf.js'
import { SPEED, unpack } from './lib/records.js'
import { draw } from './lib/draw.js'
import { own } from './lib/own.js'

const $ = id => document.getElementById(id)
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
const SAMPLE = ['C7|METHOTREXATE', 'C3|FOLIC ACID', '97|PANTOPRAZOLE', '20|ATORVASTATIN']

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six']

const raw = await fetch('pills.json').then(r => r.json())
const pills = unpack(raw)
const byUse = [...pills].sort((a, b) => b.rx - a.rx)
const day = `${raw.made.slice(0, 4)}-${raw.made.slice(4, 6)}-${raw.made.slice(6, 8)}`
$('made').textContent = `${pills.length.toLocaleString()} prescription pills, from US records on ${day}`

// Bottles give potassium chloride in mEq, and add up the two forms in nitrofurantoin capsules.
const strength = p => (p.dose.match(/ \+ /g) ?? []).length > 3 ? '' : p.base === 'POTASSIUM CHLORIDE' && p.amounts.length === 1 && p.amounts[0] >= 300 ? `${Math.round(p.amounts[0] / 74.55)} mEq`
  : /25 mg \+ NITROFURANTOIN/.test(p.dose) ? '100 mg' : written(p)
const written = p => (p.dose.match(/[\d.]+ (?:mg|ug|g|meq|\[iU\]|mL)\b(?:\/[\w.]+)?/g) ?? []).map(s => s.replace(/^(\.0\d*|\.\d+(?= mg$)) mg$/, (all, n) => +n < 0.1 || /THYROXINE/.test(p.base) ? `${+(n * 1000).toFixed(1)} mcg` : all).replace('ug', 'mcg').replace(/^\./, '0.')).join(' / ')
const generic = p => p.name.toLowerCase().replace(/\s+/g, ' ').replace(/(,? (delayed release )?tablets?)?,? [\d.]+ ?mg\b.*$/, '')
const plain = p => {
  if (p.own) return p.name
  // Prenatal vitamins are filed under their whole ingredient list.
  if ((p.dose.match(/ \+ /g) ?? []).length > 3) return p.brand && p.brand.length < 40 ? p.brand : `${generic(p).split(/,| and /)[0].replace(/^./, c => c.toUpperCase())} and more`
  const s = generic(p)
  // Bottles often drop the salt, except where two salts are two different medicines.
  const short = /^(metoprolol|hydroxyzine|diclofenac|doxycycline)|,| and /.test(s) ? s : s.replace(/(?<=\w{4}) (hydrochloride|hcl|sodium|besylate|bisulfate|calcium|potassium|maleate|bitartrate|fumarate|mesylate|hydrobromide|oxalate|monohydrate)$/, '')
  return short[0].toUpperCase() + short.slice(1)
}
const title = p => `${plain(p)} ${strength(p)}`.trim()
const maker = p => p.makers[0].replace(/ d\/b\/a.*|\(.*?\)/gi, '').replace(/,? (inc|llc|ltd|limited|corp|corporation|co|lp|l\.p|u\.s|usa|us)\b\.?/gi, '').replace(/[,.\s]+$/, '')
const branded = p => p.brand && !generic(p).includes(p.brand.toLowerCase().split(' ')[0]) ? p.brand : ''
// The name on the bottle, for people who don't know the medicine by its generic one.
const soldAs = p => branded(p) && branded(p) !== plain(p) ? `Sold as ${branded(p)}` : p.like ? `Generic for ${p.like}` : ''
const extra = p => {
  const brand = branded(p)
  const like = p.like && p.like !== brand ? `generic for ${p.like}` : ''
  return [brand, SPEED[p.rel], like, maker(p)].filter(Boolean).join(', ')
}

let box = [], trying = location.hash === '#sample'
try { box = JSON.parse(localStorage.box ?? '[]').map(k => k.name ? own(k) : pills.find(p => p.key === k)).filter(Boolean) } catch {}

const pick = s => byUse.find(p => s === p.imprint + '|' + p.base)
const sample = () => SAMPLE.map(pick)
if (trying) box = sample()

const SHORT = { asprin: 'aspirin', hctz: 'hydrochlorothiazide', asa: 'aspirin', apap: 'acetaminophen', tmp: 'trimethoprim', smx: 'sulfamethoxazole', ntg: 'nitroglycerin' }
const SHOP = /^(folic acid|folate|asprin|acetaminophen|ibuprofen|naproxen|loratadine|cetirizine|fexofenadine|diphenhydramine|famotidine|omeprazole|loperamide|guaifenesin|docusate|bisacodyl|tylenol|advil|motrin|aleve|aspirin|bayer|excedrin|benadryl|claritin|zyrtec|allegra|vitamin|multivitamin|b12|zinc|biotin|turmeric|probiotic|glucosamine|coq10|calcium|iron|melatonin|tums|pepto|imodium|sudafed|mucinex|dulcolax|colace|senna|fish oil|magnesium)\b/i
// Brands people still say that are gone from the records, or listed only under the generic name.
const OLD = { coumadin: 'warfarin', buspar: 'buspirone', zantac: 'ranitidine', lamisil: 'terbinafine', lasix: 'furosemide', zestril: 'lisinopril', prinivil: 'lisinopril', norvasc: 'amlodipine', glucophage: 'metformin', zocor: 'simvastatin', desyrel: 'trazodone', flexeril: 'cyclobenzaprine', deltasone: 'prednisone', tenormin: 'atenolol', vicodin: 'hydrocodone', ultram: 'tramadol', catapres: 'clonidine', prilosec: 'omeprazole', pepcid: 'famotidine', mobic: 'meloxicam' }
const SHOT = /^(insulin|lantus|basaglar|humalog|novolog|tresiba|ozempic|wegovy|trulicity|mounjaro|zepbound|albuterol|ventolin|advair|symbicort|spiriva|latanoprost|timolol)/i
const first = s => s.toLowerCase().split(/[ ,]/)[0]
const names = new Set(byUse.flatMap(p => [first(p.name), first(p.brand), first(p.like)]).filter(n => n.length > 4).concat(Object.keys(OLD)))

// Every name one or two letters off, never only the closest, since Klonopin and clonidine are easy to mix up too.
function guesses(q) {
  if (SHOP.test(q.trim())) return []
  const [word, ...others] = q.toLowerCase().trim().split(/\s+/)
  const far = word.length > 5 ? 2 : word.length > 4 ? 1 : 0
  const dose = others.map(parseFloat).find(Boolean)
  const near = [...names].map(n => [distance(word, n), n]).filter(([d]) => d <= far).sort((a, b) => a[0] - b[0]).slice(0, 6)
  const each = near.map(([, n]) => {
    const all = byUse.filter(p => [p.name, p.brand, p.like].some(x => first(x) === (OLD[n] ?? n)))
    const exact = all.filter(p => p.amounts.includes(dose))
    // one of each salt and speed first, so a misspelled metoprolol still shows both kinds
    const some = exact.length ? exact : all, kinds = some.filter((p, i) => some.findIndex(q => q.base === p.base && q.rel === p.rel) === i)
    return [...new Set([...kinds, ...some])].slice(0, Math.max(2, Math.min(4, kinds.length)))
  })
  return [...new Set([0, 1, 2, 3].flatMap(i => each.map(e => e[i])).filter(Boolean))]
}

function search(q) {
  const asked = q.toLowerCase().replace(/(\d)\s*(mg|mcg|g|meq)\b/g, '$1').replace(/(\d)\/(?=\d)/g, '$1 ').trim().split(/\s+/).filter(Boolean).map(w => SHORT[w] ?? OLD[w] ?? w)
  if (!asked.length) return []
  // A bare number is a strength or a whole mark on the pill, so 5 never finds 2.5 or 50.
  const has = (p, w) => /^[\d.]+$/.test(w) ? p.amounts.includes(+w) || strength(p).split(' ').includes(w) || p.marks.includes(w) : p.words.includes(w)
  const stamped = byStamp(q, byUse)
  const starts = p => generic(p).startsWith(asked[0]) || p.brand.toLowerCase().startsWith(asked[0])
  const rest = byUse.filter(p => asked.every(w => has(p, w)))
  return [...new Set([...stamped, ...rest.filter(starts), ...rest])]
}

let described
function describe(name, then) {
  described = then
  const form = $('own').querySelector('form')
  form.reset()
  form.elements.name.value = /[a-z]{3}/i.test(name) ? name.trim() : ''
  $('own').showModal()
}
$('own').querySelector('form').onsubmit = e => {
  const p = own(Object.fromEntries(new FormData(e.target)))
  described(box.find(q => q.key === p.key) ?? p)
}
$('own').querySelector('[data-close]').onclick = () => $('own').close()

function picker(input, list, pick) {
  let hits = [], at = -1
  const show = (most = 8) => {
    const every = search(input.value)
    hits = every.slice(0, most)
    const guessed = !hits.length
    if (guessed) hits = guesses(input.value).slice(0, 8)
    at = -1
    const stamped = byStamp(input.value, pills)
    const mixed = stamped.some(p => !sameMedicine(p, stamped[0]) && p.base !== stamped[0].base)
    const shop = SHOP.test(input.value.trim()) ? '<li class="warn">Store-bought pills aren\'t in these records. You can describe yours to compare it, but ask the pharmacist too. <button class="link" data-own>Describe it</button></li>' : ''
    list.innerHTML = shop + (guessed && hits.length ? '<li class="warn"><b>No exact match. Did you mean one of these?</b> ' + (new Set(hits.map(p => p.base)).size > 1 ? 'They are different medicines, so go' : 'Go') + ' by the name on the bottle.</li>' : '') + (mixed ? '<li class="warn">More than one medicine has this stamp. Go by the name on the bottle.</li>' : '') +
      hits.map((p, i) => `<li role="option" data-i="${i}">${draw(p, { scale: Math.min(6, 80 / (p.mm * 2.4)) })}<span>${esc(title(p))}<small>${esc(extra(p))}. Stamped ${esc(p.imprint.replaceAll(';', ' ') || 'nothing')}</small></span></li>`).join('') +
      (every.length > hits.length && !guessed ? `<li class="warn"><button class="link" data-more>Show ${every.length > 60 ? 60 : `all ${every.length}`}</button></li>` : '') +
      (input.value.trim().length > 2 && !hits.length && SHOT.test(input.value.trim()) ? '<li class="warn">This only covers pills. Shots, inhalers and drops aren\'t here.</li>' : input.value.trim().length > 2 && !hits.length && !shop ? '<li class="warn">Nothing found. Try only the first letters of the name. These records have gaps, so a real pill can be missing. If yours is, ask the pharmacist. <button class="link" data-own>Describe it</button></li>' : '') +
      (hits.length ? '<li class="warn">Yours isn\'t here? The records have gaps, so ask the pharmacist. <button class="link" data-own>Describe it</button></li>' : '')
    input.setAttribute('aria-expanded', hits.length > 0)
  }
  const take = i => { const p = hits[i]; input.value = ''; show(); pick(p) }
  input.oninput = () => show()
  list.onclick = e => {
    if (e.target.closest('[data-more]')) { show(60); return }
    if (e.target.closest('[data-own]')) { describe(input.value, p => { input.value = ''; show(); pick(p) }); return }
    const li = e.target.closest('[data-i]'); if (li) take(+li.dataset.i) }
  input.onkeydown = e => {
    if (e.key === 'Enter' && hits.length) {
      e.preventDefault()
      if (at >= 0) return take(at)
    } else if (e.key === 'Enter') return
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return
    e.preventDefault()
    at = Math.max(0, Math.min(hits.length - 1, at + (e.key === 'ArrowUp' ? -1 : 1)))
    list.querySelectorAll('[data-i]').forEach((li, i) => li.setAttribute('aria-selected', i === at))
  }
}

const list = words => { const s = words.join(', ').replace(/, ([^,]*)$/, ' and $1'); return s[0].toUpperCase() + s.slice(1) }

// Same color and shape, but more than 2 mm apart, so they aren't counted as look-alikes.
const both = (pills, test) => pills.flatMap((p, i) => pills.slice(0, i).filter(q => test(p, q)).map(q => `${title(q)} and ${title(p)}`))
const sizeOnly = pills => both(pills, (p, q) => sameFace(p, q) && !twins(p, q))

function groups(found) {
  const left = new Set(found), out = []
  for (const f of found) {
    if (!left.has(f)) continue
    const group = [f]
    left.delete(f)
    for (const g of group) for (const h of left) if (g.others.includes(h.pill)) { group.push(h); left.delete(h) }
    out.push(group)
  }
  return out
}

// Size is a weaker sign than the stamp, but it helps when the pills are side by side.
const bySize = f => {
  const gaps = f.others.map(o => f.pill.mm - o.mm)
  if (f.pill.anySize || f.others.some(o => o.anySize) || !(gaps.every(g => g >= 2) || gaps.every(g => g <= -2))) return ''
  return `<small>About 2 mm ${gaps[0] < 0 ? 'smaller' : 'bigger'} than ${esc(f.others.map(o => plain(o).toLowerCase()).join(' and '))}</small>`
}
const cue = f => f.tell
  ? `Look for <span class="mark">${f.tell.show.map(esc).join('</span> and <span class="mark">')}</span>${f.tell.close ? `<small>Look closely. The other${f.others.length > 1 ? 's say' : ' says'} ${esc([...new Set(f.others.map(o => o.imprint.replaceAll(';', ' ')))].join(' or '))}</small>` : ''}${f.also.length ? `<small><b>${esc(list(f.also.map(plain)))} ${f.also.length > 1 ? 'say' : 'says'} ${esc(f.tell.show.join(' '))} too</b>, but looks different: ${esc(f.also.map(o => `${o.color.toLowerCase().replaceAll(';', ' and ')}, ${o.mm} mm`).join('; '))}</small>` : ''}${bySize(f)}`
  : !f.pill.imprint && f.others.every(o => o.imprint)
  ? `<span class="cant">No letters on this one.</span> If you see ${f.others.map(o => `<b>${esc(o.imprint.replaceAll(';', ' '))}</b>, it's ${esc(plain(o).toLowerCase())}`).join('. If you see ')}. Worn letters can look blank, so keep it in its own bottle.`
  : '<span class="cant">The stamp can\'t settle this one.</span> Keep it in its own bottle and ask the pharmacist.'

// The mark to check depends on everything else on the list, so say when a new pill moves it.
let marksBefore = new Map(), boxBefore = []
function moved(found) {
  const now = new Map(found.filter(f => f.tell).map(f => [f.pill, f.tell.show.join(' and ')]))
  const added = box.filter(p => !boxBefore.includes(p))
  const out = [...now].filter(([p, m]) => marksBefore.has(p) && marksBefore.get(p) !== m).map(([p, m]) => {
    const old = marksBefore.get(p), why = added.find(q => stampOf(q).includes(old))
    return { pill: p, say: `${why ? `${plain(why)} says ${old} too. ` : ''}On ${plain(p).toLowerCase()}, look for ${m} now, not ${old}.` }
  })
  marksBefore = now
  boxBefore = [...box]
  return { added, out }
}
// Pills that aren't taken every day, going by the usual dose on their labels.
const notDaily = p => /METHOTREXATE/.test(p.base) ? 'ONCE A WEEK for arthritis or psoriasis, unless your label says otherwise. Keep it in its own bottle.'
  : /^ALENDRON/.test(p.base) && p.amounts.some(n => n === 35 || n === 70) || /^RISEDRON/.test(p.base) && p.amounts.includes(35) ? 'Usually ONCE A WEEK, not every day. Check your label.'
  : /^(RISEDRON|IBANDRON)/.test(p.base) && p.amounts.includes(150) ? 'Usually ONCE A MONTH, not every day. Check your label.' : ''
// What each pill is for, in the person's own words. It never leaves the device.
const uses = JSON.parse(localStorage.uses ?? '{}')
// When each one is taken, copied from the bottle. Only on the card if the person asks for it.
const times = JSON.parse(localStorage.times ?? '{}')
const stampOf = p => p.imprint.split(';')

function render() {
  counter()
  if (!trying) localStorage.box = JSON.stringify(box.map(p => p.own ?? p.key))
  $('start').hidden = box.length > 0
  const found = lookalikes(box), sets = groups(found), change = moved(found)
  const lay = (p, f) => {
    const cls = [change.added.includes(p) && 'new', (change.added.includes(p) || change.out.some(o => o.pill === p)) && 'inked'].filter(Boolean).join(' ')
    return `<div class="slot ${cls}"><button data-drop="${box.indexOf(p)}" aria-label="Take out ${esc(title(p))}">×</button>
      <button class="look" data-big="${box.indexOf(p)}" aria-label="Enlarge ${esc(title(p))}">${draw(p, { circle: f?.tell?.show ?? [], scale: Math.min(15, 176 / (p.mm * (p.sides === 'two' || !p.sides && p.score !== 2 && stampOf(p).length === 2 ? 2.2 : 1.1))) })}</button>
      <div class="tag"><b>${esc(plain(p))}</b>${esc(strength(p))}</div>${f ? `<div class="cue">${cue(f)}</div>` : ''}</div>`
  }
  const alone = box.filter(p => !found.some(f => f.pill === p))
  // A 50 stamped on one pill can be the strength of another.
  const dose = found.flatMap(f => stampOf(f.pill).filter(m => /^\d+$/.test(m) && !f.pill.amounts.includes(+m))
    .flatMap(m => box.filter(q => q !== f.pill && (f.others.includes(q) || f.tell?.marks.includes(m)) && q.amounts.includes(+m)).slice(0, 1).map(q => `The ${m} on ${plain(f.pill).toLowerCase()} is only a stamp. ${plain(q)} is the one that is ${strength(q)}.`)))
  const twice = both(box, (p, q) => p.base === q.base)
  const near = sizeOnly(box), tint = both(box, nearColor)
  $('groups').innerHTML = !box.length ? '' : `${change.out.length ? `<p class="careful"><b>${esc(change.out.map(o => o.say).join(' '))}</b></p>` : ''}
    <div class="spread">${sets.map(g => `<section class="group" style="--n:${g.length}"><h3>These ${COUNT[g.length] ?? g.length} look alike</h3><div>${g.map(f => lay(f.pill, f)).join('')}</div></section>`).join('')}
    ${alone.length ? `<section class="group alone" style="--n:${alone.length}"><h3>${sets.length ? 'The rest' : alone.length < 2 ? 'Add another pill to compare' : 'No two match, if these are your exact pills'}</h3><div>${alone.map(p => lay(p)).join('')}</div></section>` : ''}</div>
    ${box.length > 1 && !trying ? '<p class="after">These are drawings, and the letters may sit in a different place on the real pill, so check each one. No letters? Turn it over. If a pill looks different or the stamp is unclear, hold that dose and call the pharmacy right away. Some medicines are risky to miss, so don\'t wait to call. Keep taking your others.</p>' : ''}
    ${dose.length ? `<p class="careful"><b>A stamp is not a dose.</b> ${esc(dose.join(' '))}</p>` : ''}
    ${box.filter(p => notDaily(p) && !/METHOTREXATE/.test(p.base)).map(p => `<p class="careful"><b>${esc(title(p))} is ${notDaily(p).toLowerCase().replace('usually', 'usually taken').replace(' check your label.', '</b> Check your label.')}</p>`).join('')}
    ${box.some(p => /METHOTREXATE/.test(p.base)) ? '<p class="careful"><b>Methotrexate is taken once a week for arthritis or psoriasis, unless your label says otherwise.</b> Its label warns that people have died after taking it every day by mistake. Keep it in its own bottle, out of the daily pill box, and ask the pharmacist if your label is unclear.</p>' : ''}
    ${twice.length ? `<p class="careful"><b>Same medicine twice?</b> ${esc(twice.join('. '))}. Ask the pharmacist if you should take both.</p>` : ''}
    ${tint.length ? `<p class="careful"><b>Close in color.</b> ${esc(tint.join('. '))}. In poor light these can look the same, so check the stamp too.</p>` : ''}
    ${near.length ? `<p class="careful"><b>Only size tells these apart.</b> ${esc(near.join('. '))}. Check the stamp too.</p>` : ''}
    ${found.filter(f => OPIOID.test(f.pill.base)).map(f => `<p class="careful"><b>${esc(plain(f.pill))} is an opioid.</b> Keep it in its own bottle, locked up and away from the daily pills.</p>`).join('')}
    ${trying ? '<p class="after"><button class="link" id="clear">Use your own pills</button></p>' : ''}`

  const ask = sets.length ? oneRequest(box, pills) : null
  const say = $('request').lastElementChild
  $('request').hidden = !ask
  if (ask && !ask.best) say.innerHTML = '<p>Changing one maker won\'t fix this. Ask for large separate labels, or for packs sorted by day and time.</p>'
  else if (ask) {
    const { from, makers, left, bad } = ask.best
    const names = [...new Set(makers.map(m => maker(m.pill)))]
    const still = lookalikes(box.map(p => p === from ? { ...makers[0].pill, size: makers[0].pill.mm } : p)).map(f => plain(f.pill).toLowerCase())
    say.innerHTML = `<p>Read this to the pharmacist.</p>
      <p class="say">My ${esc(plain(from).toLowerCase())} ${esc(strength(from))} looks like another pill I take. Could you fill it with ${esc(names.join(', or '))}?</p>
      <p>${left === ask.now ? `It would still look alike, but ${bad ? 'fewer pills would be left without a mark to check' : 'every look-alike would have a mark to check'}.` : left ? `That leaves ${left} look-alike ${left === 1 ? 'pair' : 'pairs'} instead of ${ask.now}. ${esc(list(still))} would still look alike.` : 'Then none of these would look alike.'} Don't change anything yourself.</p>`
  }

  $('card').hidden = box.length < 2
  $('card').lastElementChild.innerHTML = box.length < 2 ? '' : `<h2>My pill card</h2>
    <p class="first">Something new or unfamiliar? Ask the pharmacist before it goes in the weekly pill box.</p>
    <table>${box.map(p => { const f = found.find(x => x.pill === p); return `<tr><td>${draw(p, { circle: f?.tell?.show ?? [], scale: Math.min(16, 250 / (Math.max(...box.map(q => q.mm)) * 2.4)) })}</td><td><b>${esc(title(p))}</b>${soldAs(p) ? `<small class="sold">${esc(soldAs(p))}</small>` : ''}<label class="use">For <input data-use="${esc(p.key)}" value="${esc(uses[p.key] ?? '')}" aria-label="What ${esc(title(p))} is for"></label>${localStorage.timed ? `<label class="use when">${notDaily(p) ? 'Day and time' : 'Time'} <input data-time="${esc(p.key)}" value="${esc(times[p.key] ?? '')}" aria-label="When ${esc(title(p))} is taken"></label>` : ''}${p.own ? '<small>Typed in by hand</small>' : ''}${notDaily(p) ? `<strong>${notDaily(p)}</strong>` : ''}</td><td>${f ? cue(f) : `Stamped <span class="mark">${esc(p.imprint.replaceAll(';', ' ') || 'nothing')}</span>`}</td></tr>` }).join('')}</table>
    <p><b>Go by the bottle label first.</b> These are drawings, so the letters may sit in a different place on the real pill. The mark is a second check. If a pill looks different or the stamp is unclear, hold that dose and call the pharmacy right away. Some medicines are risky to miss, so don't wait to call. Keep taking your others.</p>
    <p><b>Keep this card complete.</b> List vitamins, supplements and store-bought pills too, and write in anything that isn't a pill. Show it to your caregivers, doctor and pharmacist.</p>
    <p><b>After every refill, check the stamps again.</b> If one changed, call the pharmacy and redo this card.</p>
    <p class="fine">Made ${new Date().toLocaleDateString()} from public records. Not medical advice. Nobody has checked these medicines for safety.</p>
    <div class="noprint"><label class="tick"><input type="checkbox" id="timed"${localStorage.timed ? ' checked' : ''}> Add a line for the time each one is taken. Copy it from the bottle label</label><label class="tick"><input type="checkbox" id="held"> I held each pill next to its drawing and the letters match</label><button class="main" id="print" disabled>Print the card</button></div>`
}

const SIZES = ['1', '1.25', '1.5']
function size(s) {
  localStorage.size = s
  document.body.style.setProperty('--size', s)
  $('bigger').textContent = s === '1.5' ? 'Normal text' : 'Larger text'
}
size(SIZES.includes(localStorage.size) ? localStorage.size : '1')

document.addEventListener('click', e => {
  const t = e.target
  if (t.dataset.drop) { box.splice(+t.dataset.drop, 1); render() }
  const picked = +t.closest('[data-guess]')?.dataset.guess
  // The first wrong pick moves on to the answer. After that it asks again.
  if (picked) picked > 0 ? guess(picked) : guess(picked === -1 ? 1 : -picked - 1, true)
  if (t.dataset.step) guess(+t.dataset.step)
  if (t.closest('[data-big]')) {
    const p = box[t.closest('[data-big]').dataset.big]
    $('big').innerHTML = `${draw(p, { scale: 520 / (p.mm * 2.2) })}<p><b>${esc(title(p))}</b>${esc(extra(p))}. Stamped ${esc(p.imprint.replaceAll(';', ' ') || 'nothing')}. ${p.anySize ? 'Size not given' : `About ${p.mm} mm long`}. Drawn much larger than life.</p><button class="main" autofocus>Close</button>`
    $('big').showModal()
  } else if (t.closest('#big')) $('big').close()
  if (t.id === 'bigger') size(SIZES[(SIZES.indexOf(localStorage.size ?? '1') + 1) % SIZES.length])
  if (t.id === 'clear') { trying = false; box = []; history.replaceState(null, '', location.pathname); render(); $('find').focus() }
  if (t.id === 'print') print()
  if (t.dataset.try !== undefined) { trying = true; box = sample(); render() }
  if (t.id === 'sample') {
    // One at a time, so you can see each pill being compared with the rest.
    trying = true
    const next = sample(), slow = !matchMedia('(prefers-reduced-motion: reduce)').matches
    const add = () => {
      if (!trying || !next.length || box.includes(next[0])) return
      box.push(next.shift())
      render()
      if (next.length) slow ? setTimeout(add, 1100) : add()
    }
    add()
  }
  if (t.dataset.tab) open(t.dataset.tab)
})
function open(tab) {
  if (tab === 'home') guess()
  document.body.dataset.on = tab
  document.querySelectorAll('main').forEach(m => { m.hidden = m.id !== tab })
  document.querySelectorAll('nav [data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab))
  scrollTo(0, 0)
}
document.addEventListener('input', e => {
  const { use, time } = e.target.dataset
  if (use) { uses[use] = e.target.value; localStorage.uses = JSON.stringify(uses) }
  if (time) { times[time] = e.target.value; localStorage.times = JSON.stringify(times) }
})
document.addEventListener('change', e => {
  if (e.target.id === 'held') $('print').disabled = !e.target.checked
  if (e.target.id === 'timed') {
    const held = $('held').checked
    localStorage.timed = e.target.checked ? '1' : ''
    render()
    $('held').checked = held
    $('print').disabled = !held
    $('timed').focus()
  }
})
picker($('find'), $('hits'), p => {
  if (trying) { trying = false; box = [] }
  if (!box.includes(p)) box.push(p)
  render()
  $('find').focus()
})
picker($('add'), $('adds'), p => {
  if (trying) { trying = false; box = [] }
  if (!box.includes(p)) box.push(p)
  render()
  $('add').focus()
})

const first10 = await fetch('stock.json').then(r => r.json())
$('stocklist').innerHTML = `<p>These ten changes helped the most in our simulation. People with look-alikes went from ${first10.before}% to ${first10.after}%.</p>
  <table>${first10.changes.map(([a, b]) => [pills[a], pills[b]]).map(([a, b]) => `<tr><td><b>${esc(title(b))}</b>${SPEED[b.rel] ? `<small>${SPEED[b.rel]}</small>` : ''}</td><td>${draw(a, { scale: Math.min(5, 100 / (a.mm * 2.2)) })}<small>${esc(maker(a))}</small></td><td>to</td><td>${draw(b, { scale: Math.min(5, 100 / (b.mm * 2.2)) })}<small>${esc(maker(b))}</small></td></tr>`).join('')}</table>`

// What is on the shelf, by medicine. Starts with every usual maker, so it agrees with what My pills suggests asking for.
const stock = new Map()
const shelfFor = p => {
  const all = makers(p, byUse), options = [...new Set([p, ...all])].slice(0, 7), key = options.map(q => q.key).sort().join()
  if (!stock.has(key)) stock.set(key, new Set(options))
  return { options: options.sort((a, b) => b.rx - a.rx), have: stock.get(key) }
}
let shown = []
function counter() {
  if (!box.length) { $('fill').innerHTML = '<p><button class="link" data-try>Try a sample list</button></p>'; $('shelf').hidden = true; return }
  shown = box.map(shelfFor)
  const choices = shown.map(({ options, have }, i) => { const c = options.filter(q => have.has(q)); return c.length ? c : [box[i]] })
  const { picks } = choose(choices, box)
  const was = clashes(box), now = clashes(picks)
  const row = list => `<div class="pills">${list.map((p, i) => `<div class="slot${p !== box[i] ? ' swapped' : ''}">${draw(p, { scale: Math.min(10.5, 172 / (p.mm * (p.imprint.includes(';') && p.sides !== 'one' && p.sides !== 'flat' ? 2.2 : 1.1))) })}<div>${esc(title(p))}${p !== box[i] ? `<span class="from">${esc(maker(p))}</span>` : ''}</div></div>`).join('')}</div>`
  const near = sizeOnly(picks)
  const pairs = n => n === 0 ? 'No look-alikes' : `${n} look-alike ${n === 1 ? 'pair' : 'pairs'}`
  const changed = picks.map((p, i) => [p, box[i]]).filter(([p, q]) => p !== q)
  // A different maker can also make things worse, so name one that would.
  const worse = picks.flatMap((p, i) => p === box[i] ? [] : choices[i].filter(q => clashes(picks.with(i, q)) > now + 1)
    .map(q => `From ${maker(q)}, ${plain(q).toLowerCase()} would look like ${list(picks.filter((o, k) => k !== i && twins(o, q)).map(o => plain(o).toLowerCase())).replace(/^./, c => c.toLowerCase())}`)).slice(0, 1)
  const still = lookalikes(picks).map(f => `${plain(f.pill)}, ${f.tell ? `look for ${f.tell.show.join(' and ')}` : 'no safe mark'}`)
  $('fill').innerHTML = `<div class="turn"><section><h3>${pairs(was)} now</h3>${row(box)}</section>
    <section><h3>${now < was ? `${pairs(now)} this way` : changed.length ? 'With what you have' : was ? 'Nothing in stock improves this' : 'Nothing to change'}</h3>${changed.length ? row(picks) : ''}</section></div>
    ${near.length ? `<p class="careful"><b>Only size tells these apart.</b> ${esc(near.join('. '))}.</p>` : ''}
    ${still.length ? `<p class="careful"><b>Still alike, so tell the person what to look for.</b> ${esc(still.join('. '))}.</p>` : ''}
    ${worse.length ? `<p><b>Not just any maker works.</b> ${esc(worse[0])}.</p>` : ''}
    <p>For pharmacists only. No pharmacist has checked these swap rules yet, so you make the final call. ${changed.length ? 'Tell the person the look will change. ' : ''}Coverage, allergies and interactions aren't checked.</p>`
  $('shelf').hidden = false
  $('shelf').lastElementChild.innerHTML = `<div class="shelves">${shown.map(({ options, have }, i) => `<fieldset><legend>${esc(title(box[i]))}</legend>${fixed(box[i]) ? '<p>Left with the usual maker. A small change can matter with this one, or it is a controlled medicine.</p>' : options.map((q, k) => `<label class="tick"><input type="checkbox" data-shelf="${i},${k}"${have.has(q) ? ' checked' : ''}> <span>${draw(q, { scale: Math.min(4, 80 / (q.mm * 2.2)) })}</span> ${esc(maker(q))}</label>`).join('')}</fieldset>`).join('')}</div>`
}
document.addEventListener('change', e => {
  if (!e.target.dataset.shelf) return
  const [i, k] = e.target.dataset.shelf.split(',').map(Number), { options, have } = shown[i]
  e.target.checked ? have.add(options[k]) : have.delete(options[k])
  counter()
  document.querySelector(`[data-shelf="${i},${k}"]`).focus()
})

// The opening uses the same records and the same rules as the rest of the page.
// Both labels say the letters are on one side and the score line is on the other.
const record = (stamp, setid, more) => ({ ...pills.find(p => p.imprint === stamp && p.setid === setid), ...more })
const WEEKLY = record('C7', '04a95db9-a124-4b97-bd71-1c37a6b3b0c8', { use: 'arthritis, once a week' })
const DAILY = record('C3', '0eea15e4-7e5d-44e9-818b-a0bdf5271c78', { use: 'vitamin, every day' })
const STEPS = [
  { head: 'It\'s Tuesday. Is this her daily vitamin?', say: 'Grandma takes a yellow vitamin every day and a yellow arthritis pill once a week. Taking the weekly one every day can kill her. In 2019 someone swapped these two medicines and <a href="#about" data-tab="about">went to the hospital</a>.', lay: [WEEKLY], ask: 'No' },
  { head: 'Right. That\'s the weekly pill.', wrong: 'No. That\'s the weekly pill.', say: 'Both are round and yellow. The weekly one is 2 mm smaller, but you can\'t tell that from one pill in your hand. So Same Pill picks the mark to look for.', lay: [WEEKLY, DAILY], next: 'Let me try again' },
  { head: 'Is this her daily vitamin?', wrong: 'Look again. The vitamin says C3.', say: 'The weekly pill says C7. The vitamin says C3.', lay: [DAILY], ask: 'Yes' },
  { head: 'You got it.', say: 'Same Pill compares all of someone\'s pills and circles the one mark to check on each. Go by the bottle first. The mark is a second check.', lay: [WEEKLY, DAILY] }
]
function guess(step = 0, missed) {
  const { head, wrong, say, lay, next, ask } = STEPS[step]
  const found = lookalikes(lay)
  const more = ask ? ['Yes', 'No'].map(a => `<button class="main" data-guess="${a === ask ? step + 1 : -step - 1}">${a}</button>`).join('') + (step ? '' : '<button class="link" data-tab="box">Check your own pills</button>')
    : next ? `<button class="main" data-step="${step + 1}">${next}</button>`
    : '<button class="main" data-tab="box">Check my pills</button><button class="link" data-tab="counter">I work at a pharmacy</button>'
  $('home').innerHTML = `<h2>${missed ? wrong : head}</h2>
    <div class="lay${ask ? ' alone' : ''}${step < 3 ? ' faint' : ''}">${lay.map(p => `<div>${draw(p, { circle: found.find(f => f.pill === p)?.tell?.show ?? [] })}${ask ? '' : `<div class="tag"><b>${esc(plain(p))}</b>${p.use}</div>`}</div>`).join('')}</div>
    <div class="said"><p>${say}</p><div class="go">${more}</div></div>`
}
open(box.length ? 'box' : 'home')
render()
