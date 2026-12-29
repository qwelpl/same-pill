import { distance, lookalikes, nearColor, shapeClass } from './lib/tell.js'
import { byStamp, check, sameMedicine } from './lib/refill.js'
import { fixed, OPIOID, oneRequest } from './lib/swap.js'
import { choose, clashes, makers, sameFace, twins } from './lib/shelf.js'
import { SPEED, unpack } from './lib/records.js'
import { words } from './lib/words.js'
import { draw } from './lib/draw.js'

const $ = id => document.getElementById(id)
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
const SAMPLE = ['AN;514|SPIRONOLACTONE', 'HH210|DONEPEZIL', '97|PANTOPRAZOLE', '20|ATORVASTATIN'], THIRD = 'AN;361|FOLIC ACID'

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six']

const raw = await fetch('pills.json').then(r => r.json())
const pills = unpack(raw)
const byUse = [...pills].sort((a, b) => b.rx - a.rx)
const day = `${raw.made.slice(0, 4)}-${raw.made.slice(4, 6)}-${raw.made.slice(6, 8)}`
$('made').textContent = `${pills.length.toLocaleString()} prescription pills, from US records on ${day}`

const strength = p => (p.dose.match(/[\d.]+ (?:mg|ug|g|meq|\[iU\]|mL)\b(?:\/[\w.]+)?/g) ?? []).map(s => s.replace(/^(\.0\d*|\.\d+(?= mg$)) mg$/, (all, n) => +n < 0.1 || /THYROXINE/.test(p.base) ? `${+(n * 1000).toFixed(1)} mcg` : all).replace('ug', 'mcg').replace(/^\./, '0.')).join(' / ')
const generic = p => p.name.toLowerCase().replace(/\s+/g, ' ').replace(/(,? (delayed release )?tablets?)?,? [\d.]+ ?mg\b.*$/, '')
const plain = p => {
  const s = generic(p)
  // Bottles often drop the salt, except where two salts are two different medicines.
  const short = /^(metoprolol|hydroxyzine|diclofenac|doxycycline)|,| and /.test(s) ? s : s.replace(/(?<=\w{4}) (hydrochloride|hcl|sodium|besylate|bisulfate|calcium|potassium|maleate|bitartrate|fumarate|mesylate|hydrobromide|oxalate|monohydrate)$/, '')
  return short[0].toUpperCase() + short.slice(1)
}
const title = p => `${plain(p)} ${strength(p)}`
const maker = p => p.makers[0].replace(/ d\/b\/a.*|\(.*?\)/gi, '').replace(/,? (inc|llc|ltd|limited|corp|corporation|co|lp|l\.p|u\.s|usa|us)\b\.?/gi, '').replace(/[,.\s]+$/, '')
const extra = p => {
  const brand = p.brand && !generic(p).includes(p.brand.toLowerCase().split(' ')[0]) ? p.brand : ''
  const like = p.like && p.like !== brand ? `generic for ${p.like}` : ''
  return [brand, SPEED[p.rel], like, maker(p)].filter(Boolean).join(', ')
}

let box = [], trying = location.hash === '#sample'
try { box = JSON.parse(localStorage.box ?? '[]').map(k => pills.find(p => p.key === k)).filter(Boolean) } catch {}

const pick = s => byUse.find(p => s === p.imprint + '|' + p.base)
const sample = () => SAMPLE.map(pick)
if (trying) box = sample()

const SHORT = { hctz: 'hydrochlorothiazide', asa: 'aspirin', apap: 'acetaminophen', tmp: 'trimethoprim', smx: 'sulfamethoxazole', ntg: 'nitroglycerin' }
const SHOP = /^(acetaminophen|ibuprofen|naproxen|loratadine|cetirizine|fexofenadine|diphenhydramine|famotidine|omeprazole|loperamide|guaifenesin|docusate|bisacodyl|tylenol|advil|motrin|aleve|aspirin|bayer|excedrin|benadryl|claritin|zyrtec|allegra|vitamin|calcium|iron|melatonin|tums|pepto|imodium|sudafed|mucinex|dulcolax|colace|senna|fish oil|magnesium)\b/i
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
  const asked = q.toLowerCase().replace(/(\d)\s*(mg|mcg|g|meq)\b/g, '$1').trim().split(/\s+/).filter(Boolean).map(w => SHORT[w] ?? OLD[w] ?? w)
  if (!asked.length) return []
  // A bare number is a strength or a whole mark on the pill, so 5 never finds 2.5 or 50.
  const has = (p, w) => /^[\d.]+$/.test(w) ? p.amounts.includes(+w) || p.marks.includes(w) : p.words.includes(w)
  const stamped = byStamp(q, byUse)
  const starts = p => generic(p).startsWith(asked[0]) || p.brand.toLowerCase().startsWith(asked[0])
  const rest = byUse.filter(p => asked.every(w => has(p, w)))
  return [...new Set([...stamped, ...rest.filter(starts), ...rest])]
}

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
    const shop = SHOP.test(input.value.trim()) ? '<li class="warn">Shop-bought versions aren\'t in these records, so this can\'t check them.</li>' : ''
    list.innerHTML = shop + (guessed && hits.length ? '<li class="warn"><b>No exact match. Did you mean one of these?</b> ' + (new Set(hits.map(p => p.base)).size > 1 ? 'They are different medicines, so go' : 'Go') + ' by the name on the bottle.</li>' : '') + (mixed ? '<li class="warn">More than one medicine has this stamp. Go by the name on the bottle.</li>' : '') +
      hits.map((p, i) => `<li role="option" data-i="${i}">${draw(p, { scale: Math.min(6, 80 / (p.mm * 2.4)) })}<span>${esc(title(p))}<small>${esc(extra(p))}. Stamped ${esc(p.imprint.replaceAll(';', ' ') || 'nothing')}</small></span></li>`).join('') +
      (every.length > hits.length && !guessed ? `<li class="warn"><button class="link" data-more>Show ${every.length > 60 ? 60 : `all ${every.length}`}</button></li>` : '') +
      (input.value.trim().length > 2 && !hits.length && SHOT.test(input.value.trim()) ? '<li class="warn">This only covers pills. Shots, inhalers and drops aren\'t here.</li>' : input.value.trim().length > 2 && !hits.length && !shop ? '<li class="warn">Nothing found. Try only the first letters of the name.</li>' : '')
    input.setAttribute('aria-expanded', hits.length > 0)
  }
  const take = i => { const p = hits[i]; input.value = ''; show(); pick(p) }
  input.oninput = () => show()
  list.onclick = e => {
    if (e.target.closest('[data-more]')) { show(60); return }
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

// The answer has to read the same without its color.
const SIGN = { yes: '✓', no: '✕', unknown: '?' }
const head = (kind, text) => `<h2><span class="sign" aria-hidden="true">${SIGN[kind]}</span>${text}</h2>`

const cue = f => f.tell
  ? `Look for <span class="mark">${f.tell.show.map(esc).join('</span> and <span class="mark">')}</span>${f.tell.close ? `<small>Look closely. The other says ${esc(f.others.map(o => o.imprint.replaceAll(';', ' ')).join(', or '))}</small>` : ''}${f.also.length ? `<small><b>${esc(list(f.also.map(plain)))} ${f.also.length > 1 ? 'say' : 'says'} ${esc(f.tell.show.join(' '))} too</b>, but looks different: ${esc(f.also.map(o => `${o.color.toLowerCase().replaceAll(';', ' and ')}, ${o.mm} mm`).join('; '))}</small>` : ''}`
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
const stampOf = p => p.imprint.split(';')

function render() {
  counter()
  if (!trying) localStorage.box = JSON.stringify(box.map(p => p.key))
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
  const dose = found.flatMap(f => (f.tell?.marks ?? []).filter(m => /^\d+$/.test(m) && !f.pill.amounts.includes(+m))
    .flatMap(m => box.filter(q => q !== f.pill && q.amounts.includes(+m)).slice(0, 1).map(q => `The ${m} on ${plain(f.pill).toLowerCase()} is only a stamp. ${plain(q)} is the one that is ${strength(q)}.`)))
  const twice = both(box, (p, q) => p.base === q.base)
  const near = sizeOnly(box), tint = both(box, nearColor)
  $('groups').innerHTML = !box.length ? '' : `${change.out.length ? `<p class="careful"><b>${esc(change.out.map(o => o.say).join(' '))}</b></p>` : ''}
    <div class="spread">${sets.map(g => `<section class="group" style="--n:${g.length}"><h3>These ${COUNT[g.length] ?? g.length} look alike</h3><div>${g.map(f => lay(f.pill, f)).join('')}</div></section>`).join('')}
    ${alone.length ? `<section class="group alone" style="--n:${alone.length}"><h3>${sets.length ? 'The rest' : alone.length < 2 ? 'Add another pill to compare' : 'No two match in color, shape and size'}</h3><div>${alone.map(p => lay(p)).join('')}</div></section>` : ''}</div>
    ${sets.length && !trying ? '<p class="after">Check that each drawing matches your pill. Another maker\'s pill has other letters.</p>' : ''}
    ${dose.length ? `<p class="careful"><b>A stamp is not a dose.</b> ${esc(dose.join(' '))}</p>` : ''}
    ${twice.length ? `<p class="careful"><b>Same medicine twice?</b> ${esc(twice.join('. '))}. Ask the pharmacist if you should take both.</p>` : ''}
    ${tint.length ? `<p class="careful"><b>Close in color.</b> ${esc(tint.join('. '))}. In poor light these can look the same, so check the stamp too.</p>` : ''}
    ${near.length ? `<p class="careful"><b>Only size tells these apart.</b> ${esc(near.join('. '))}. Check the stamp too.</p>` : ''}
    ${found.filter(f => OPIOID.test(f.pill.base)).map(f => `<p class="careful"><b>${esc(plain(f.pill))} is an opioid.</b> Keep it in its own bottle, locked up and away from the daily pills.</p>`).join('')}
    ${trying ? `<p class="after">${box.length === SAMPLE.length ? '<button class="main" id="third">Add folic acid</button>' : ''}<button class="link" id="clear">Use your own pills</button></p>` : ''}`

  const ask = sets.length ? oneRequest(box, pills) : null
  const say = $('request').lastElementChild
  $('request').hidden = !ask
  if (ask && !ask.best) say.innerHTML = '<p>Changing one maker won\'t fix this. Ask for large separate labels, or for packs sorted by day and time.</p>'
  else if (ask) {
    const { from, makers, left } = ask.best
    const names = [...new Set(makers.map(m => maker(m.pill)))]
    const still = lookalikes(box.map(p => p === from ? { ...makers[0].pill, size: makers[0].pill.mm } : p)).map(f => plain(f.pill).toLowerCase())
    say.innerHTML = `<p>Read this to the pharmacist.</p>
      <p class="say">My ${esc(plain(from).toLowerCase())} ${esc(strength(from))} looks like another pill I take. Could you fill it with ${esc(names.join(', or '))}?</p>
      <p>${left ? `That leaves ${left} look-alike ${left === 1 ? 'pair' : 'pairs'} instead of ${ask.now}. ${esc(list(still))} would still look alike.` : 'Then none of these would look alike.'} Don't change anything yourself.</p>`
  }

  $('card').hidden = box.length < 2
  $('card').lastElementChild.innerHTML = box.length < 2 ? '' : `<h2>My pill card</h2><p>Made ${new Date().toLocaleDateString()}. Make a new card whenever a medicine is added, dropped or looks different. Pills and vitamins bought without a prescription aren't checked.</p>
    <table>${box.map(p => { const f = found.find(x => x.pill === p); return `<tr><td>${draw(p, { circle: f?.tell?.show ?? [], scale: Math.min(9, 140 / (p.mm * 2.4)) })}</td><td><b>${esc(title(p))}</b><small>${esc(extra(p))}</small></td><td>${f ? cue(f) : 'No look-alike found among the pills on this card'}</td></tr>` }).join('')}</table>
    <div class="noprint"><label class="tick"><input type="checkbox" id="held"> I held each pill next to its drawing and the letters match</label><button class="main" id="print" disabled>Print the card</button></div>`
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
    $('big').innerHTML = `${draw(p, { scale: 520 / (p.mm * 2.2) })}<p><b>${esc(title(p))}</b>${esc(extra(p))}. Stamped ${esc(p.imprint.replaceAll(';', ' ') || 'nothing')}. About ${p.mm} mm long. Drawn much larger than life.</p><button class="main" autofocus>Close</button>`
    $('big').showModal()
  } else if (t.closest('#big')) $('big').close()
  if (t.id === 'bigger') size(SIZES[(SIZES.indexOf(localStorage.size ?? '1') + 1) % SIZES.length])
  if (t.id === 'clear') { trying = false; box = []; history.replaceState(null, '', location.pathname); render(); $('find').focus() }
  if (t.id === 'print') print()
  if (t.dataset.try !== undefined) { trying = true; box = sample(); render() }
  if (t.id === 'third') { box.push(pick(THIRD)); render() }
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
document.addEventListener('change', e => { if (e.target.id === 'held') $('print').disabled = !e.target.checked })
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
  $('fill').innerHTML = `<div class="turn"><section><h3>${pairs(was)} now</h3>${row(box)}</section>
    <section><h3>${now < was ? `${pairs(now)} this way` : changed.length ? 'With what you have' : was ? 'Nothing in stock improves this' : 'Nothing to change'}</h3>${changed.length ? row(picks) : ''}</section></div>
    ${near.length ? `<p class="careful"><b>Only size tells these apart.</b> ${esc(near.join('. '))}.</p>` : ''}
    <p>You make the final call. ${changed.length ? 'Tell the person the look will change. ' : ''}Coverage, allergies and interactions aren't checked.</p>`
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
// Each of these has all its letters on one side, read on its label.
const record = (stamp, setid, more) => ({ ...pills.find(p => p.imprint === stamp && p.setid === setid), ...more })
const HEART = record('AN;514', '951b8948-dc0f-4aef-9910-82c252de936d', { use: 'heart' })
const MEMORY = record('HH210', '042a59ea-131a-4806-b0f4-2f791d4414e2', { use: 'memory' })
const FOLIC = record('AN;361', 'fd85395e-6a0b-4072-a80b-36095c0c6dd6', { use: 'vitamin', score: 1 })
const OTHER = record('661', '99bbc053-0e41-4b4d-979a-db610908f2de', { use: 'heart' })
const STOMACH = record('97', '9c983da1-a8e0-479e-8816-5d5668ea242e', { use: 'stomach acid' })
const LIPIDS = record('20', 'd0a0feb6-84f0-4693-a11f-eb4f7ae0a87d', { use: 'cholesterol' })
const HEART2 = record('SP;IT;50', '768563dc-a619-44dc-b97f-1a7e71fd56a0', { use: 'heart' })
const STOMACH2 = record('I;52', '7418f358-f536-4de6-adf0-562b4373f2e3', { use: 'stomach acid' })
const pairs = lay => `${COUNT[clashes(lay)]} look-alike pair${clashes(lay) === 1 ? '' : 's'}`
const ALL = [HEART, MEMORY, FOLIC, STOMACH, LIPIDS], ONE = ALL.with(0, OTHER), BEST = ALL.with(0, HEART2).with(3, STOMACH2)
const STEPS = [
  { head: 'Grandma takes both. Which one is for her heart?', say: 'Tap your guess. The other pill is for memory. Mix them up, and she could miss one and take the other twice. Same Pill shows which letters to check.', lay: [HEART, MEMORY], guess: true },
  { head: 'Lucky guess?', wrong: 'That\'s her memory pill.', say: 'A pressed-in stamp is hard to see, and it never says what the pill is for. So Same Pill picks the one mark to look for. Her heart pill says 514.', lay: [HEART, MEMORY], next: 'Let me try again' },
  { head: 'Which one is it now?', wrong: 'Not that one. Look for 514.', say: 'Her heart pill says 514.', lay: [MEMORY, HEART], guess: true },
  { head: 'You got it.', say: 'That is what Same Pill does. It compares all of someone\'s pills and shows the one mark to check on each.', lay: [MEMORY, HEART] },
  { head: 'AN would have stopped working.', say: 'Her new prescription vitamin says AN too. Same Pill skips marks that many pills share, so 514 still picks out her heart pill.', lay: [HEART, MEMORY, FOLIC], next: 'Could they just look different?' },
  { head: 'White makes a new mix-up.', say: `Another maker sells her heart pill in white, but she takes two white pills too. Her list has ${pairs(ALL)}, and this swap still leaves ${COUNT[clashes(ONE)]}.`, lay: ONE, next: 'Check her whole list' },
  { head: 'Compare all of them.', say: `Same Pill tries every mix of makers a pharmacy has in stock. These two swaps leave ${pairs(BEST)}. FDA rates both as interchangeable.`, lay: BEST }
]
function guess(step = 0, missed) {
  const { head, wrong, say, lay, next, guess: ask } = STEPS[step]
  const found = ask ? [] : lookalikes(lay)
  const more = next ? `<button class="main" data-step="${step + 1}">${next}</button>`
    : ask ? '<button class="link" data-tab="box">Check your own pills</button>'
    : `<button class="main" data-tab="box">Check my pills</button><button class="link" ${STEPS[step + 1] ? `data-step="${step + 1}">What if she adds a pill?` : 'data-tab="counter">I work at a pharmacy'}</button>`
  $('home').innerHTML = `<h2>${missed ? wrong : head}</h2>
    <div class="lay${lay.length > 3 ? ' five' : lay.length > 2 ? ' three' : ''}${step < 3 ? ' faint' : ''}">${lay.map(p => {
      const pill = draw(p, { circle: found.find(f => f.pill === p)?.tell?.show ?? [] })
      if (ask) return `<button data-guess="${p === HEART ? step + 1 : -step - 1}" aria-label="The pill stamped ${p.imprint.replace(';', ' ')}">${pill}</button>`
      return `<div class="${step > 3 && !STEPS[step - 1].lay.includes(p) ? 'new' : ''}">${pill}<div class="tag"><b>${esc(generic(p).split(' ').slice(0, p === FOLIC ? 2 : 1).join(' ').replace(/^./, c => c.toUpperCase()))}</b>${p.use}</div></div>`
    }).join('')}</div>
    <div class="said"><p>${say}</p><div class="go">${more}</div></div>`
}
open(box.length ? 'box' : 'home')

let bottle
$('color').innerHTML = '<option value="">Not sure</option>' + [...new Set(byUse.map(p => p.color))].slice(0, 24).map(c => `<option value="${c}">${c.toLowerCase().replace(';', ' and ')}</option>`).join('')
picker($('bottle'), $('bottles'), p => {
  bottle = p
  $('hand').hidden = false
  wipe()
  $('chosen').innerHTML = `Bottle says <b>${esc(title(p))}</b><small>${esc(extra(p))}</small>`
  hold()
  $('stamp').focus()
})
const SHAPES = [['', 'Not sure'], ['ROUND', 'round'], ['OVAL', 'long or oval'], ['TRIANGLE', 'triangle'], ['SQUARE', 'square'], ['RECTANGLE', 'rectangle'], ['DIAMOND', 'diamond'], ['PENTAGON', 'five sides'], ['HEXAGON', 'six sides'], ['OCTAGON', 'eight sides']]
$('shape').innerHTML = SHAPES.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')
const small = (list, more) => `<div class="pair">${list.map(p => `<figure><div class="drawn">${draw(p, { scale: Math.min(16, 230 / (p.mm * 2.2)) })}</div><figcaption><div class="name">${esc(title(p))}</div><small>${esc(extra(p))}. Stamped ${esc(p.imprint.replaceAll(';', ' '))}${more ? `<br>${esc(more(p))}` : ''}</small></figcaption></figure>`).join('')}</div>`

const wipe = () => { $('answer').className = $('answer').innerHTML = '' }
for (const id of ['stamp', 'color', 'shape']) $(id).addEventListener('input', wipe)

// The pill in your hand, drawn as you describe it. The size is a guess, so none is shown.
function hold() {
  const shape = $('shape').value || 'ROUND', typed = $('stamp').value.trim().toUpperCase().split(/[;\s]+/).slice(0, 4).join(';')
  $('hold').innerHTML = draw({ color: $('color').value || 'WHITE', shape, imprint: typed, mm: shape === 'ROUND' ? 10 : 15, score: 1, sides: 'one' }, { scale: 22 }).replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"')
}
for (const id of ['stamp', 'color', 'shape']) $(id).addEventListener('input', hold)

function answer(ruledOut = [], looked = false) {
  // An old answer must never outlive the pill it was about.
  wipe()
  const r = check(bottle, { stamp: $('stamp').value, color: $('color').value, shape: $('shape').value, ruledOut, looked }, pills)
  if (r.same) {
    const seen = p => `${p.color.toLowerCase().replaceAll(';', ' and ')}, ${SHAPES.find(([v]) => v && shapeClass(v) === shapeClass(p.shape))?.[1] ?? p.shape.toLowerCase()}, ${p.mm} mm`
    $('answer').className = 'unknown'
    $('answer').innerHTML = `${head('unknown', 'Look again. Is it one of these?')}<p>They have the same stamp but are not what the bottle says. Check the color, shape and size in good light.</p>
      ${small(r.same.slice(0, 6), seen)}${r.same.length > 6 ? `<p><b>${r.same.length - 6} more</b> have this stamp too. These are the closest in look.</p>` : ''}<p>The pill that matches your bottle looks like this.</p>${small(r.found.slice(0, 1), seen)}
      <button class="main" id="none">Mine is the one that matches</button><p>If you aren't sure, call the pharmacy before you take it.</p>`
    $('none').onclick = () => answer(ruledOut, true)
    return
  }
  if (r.ask) {
    $('answer').className = 'unknown'
    // Too many to look through honestly, so narrow it down first.
    $('answer').innerHTML = r.ask.length > 6
      ? `${head('unknown', 'Can\'t tell yet.')}<p>${r.ask.length} other pills have this stamp and something more. Turn the pill over and type everything on it, then pick its color and shape. If that is already done, ask the pharmacy.</p>`
      : `${head('unknown', 'Turn the pill over. Is it one of these?')}<p>These say ${esc($('stamp').value.toUpperCase())} and something more. If yours does too, type all of it and check again.</p>${small(r.ask)}<button class="main" id="none">I looked at the back. There is nothing else on it</button>`
    if ($('none')) $('none').onclick = () => answer([...ruledOut, ...r.ask.map(p => p.imprint)], looked)
    return
  }
  if (r.answer === 'yes' && !looked && !($('color').value && $('shape').value)) {
    $('answer').className = 'unknown'
    $('answer').innerHTML = `${head('unknown', 'Does your pill look like this?')}${small(r.found.slice(0, 1), p => `${p.color.toLowerCase().replaceAll(';', ' and ')}, ${p.mm} mm`)}<button class="main" id="none">Yes, it looks like this</button><p>If it doesn't, call the pharmacy before you take it.</p>`
    $('none').onclick = () => answer(ruledOut, true)
    return
  }
  const say = words(r, bottle)
  const near = (r.near ?? []).slice(0, 3)
  $('answer').className = r.answer
  $('answer').innerHTML = `${head(r.answer, say.head)}<p>${esc(say.next)}</p>${near.length ? `<p class="careful"><b>Read the stamp once more.</b> ${near.map(p => `${esc(p.imprint.replaceAll(';', ' '))} is ${esc(title(p))}`).join('. ')}. They are easy to misread.</p>` : ''}${r.found.length ? small(r.found.slice(0, 3)) : ''}`
}
$('ask').onclick = () => answer()
render()
