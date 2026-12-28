import { words } from '../web/lib/words.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { check } from '../web/lib/refill.js'

const p = (base, dose, imprint, more) => ({ base, dose, imprint, rel: 'IR', kind: 'T', color: 'WHITE', shape: 'ROUND', clash: false, ...more })
const amlo = p('AMLODIPINE', 'AMLODIPINE BESYLATE 5 mg', '210')
const pills = [
  amlo,
  p('AMLODIPINE', 'AMLODIPINE BESYLATE 5 mg', '127;C'),
  p('AMLODIPINE', 'AMLODIPINE BESYLATE 10 mg', 'U;10'),
  p('METOPROLOL', 'METOPROLOL TARTRATE 50 mg', 'T50'),
  p('METOPROLOL', 'METOPROLOL SUCCINATE 50 mg', 'S50', { rel: 'ER' }),
  p('HYDROXYZINE', 'HYDROXYZINE DIHYDROCHLORIDE 25 mg', '50', { clash: true }),
  p('QUETIAPINE', 'QUETIAPINE FUMARATE 50 mg', '50', { clash: true })
]
const ask = (bottle, stamp, more) => check(bottle, { stamp, ...more }, pills)

test('a new maker of the same medicine passes', () => assert.equal(ask(amlo, '127 C').answer, 'yes'))
test('sides typed in the other order still match', () => assert.equal(ask(amlo, 'c 127').answer, 'yes'))
test('wrong strength fails', () => assert.equal(ask(amlo, 'U10').reason, 'different strength'))
test('long acting is not short acting', () => assert.equal(ask(pills[3], 'S50').answer, 'no'))
test('a shared stamp is never named', () => {
  const r = ask(pills[5], '50')
  assert.equal(r.answer, 'unknown')
  assert.equal(r.found.length, 2)
})
test('half a stamp is not enough', () => assert.equal(ask(amlo, '127').answer, 'unknown'))
test('wrong color is not waved through', () => assert.equal(ask(amlo, '210', { color: 'PINK' }).answer, 'unknown'))
test('no stamp, no answer', () => assert.equal(ask(amlo, '').answer, 'unknown'))

const bup = (te, app, imprint) => p('BUPROPION', 'BUPROPION HYDROCHLORIDE 150 mg', imprint, { rel: 'ER', ob: 'BUPROPION|ER|150MG', te, app })
test('12 and 24 hour bupropion are not the same', () => {
  const sr = bup('AB1', '1', 'SR'), xl = bup('AB3', '2', 'XL'), xl2 = bup('AB3', '3', 'X2')
  assert.equal(check(sr, { stamp: 'XL' }, [sr, xl, xl2]).answer, 'unknown')
  assert.equal(check(xl, { stamp: 'X2' }, [sr, xl, xl2]).answer, 'yes')
})
test('slow release with no FDA rating is never a yes', () => {
  const a = p('X', 'X 10 mg', 'A', { rel: 'ER' }), b = p('X', 'X 10 mg', 'B', { rel: 'ER' })
  assert.equal(check(a, { stamp: 'B' }, [a, b]).answer, 'unknown')
})

test('asks for the other side when one side could be something else', () => {
  const a = p('A', 'A 25 mg', '25'), e = p('E', 'E 25 mg', 'S;25')
  assert.deepEqual(check(a, { stamp: '25' }, [a, e]).ask, [e])
  assert.equal(check(a, { stamp: '25', ruledOut: ['S;25'] }, [a, e]).answer, 'yes')
})

test('XL and SR of the same drug get a plain no', () => {
  const sr = { ...bup('AB1', '1', 'SR'), like: 'Wellbutrin SR' }, xl = { ...bup('AB3', '2', 'XL'), like: 'Wellbutrin XL' }
  const r = check(xl, { stamp: 'SR' }, [sr, xl])
  assert.equal(r.answer, 'no')
  assert.match(r.reason, /Wellbutrin SR, not Wellbutrin XL/)
})

test('a stamp shared by two other medicines is still a no', () => {
  const pill = (base, imprint) => ({ base, dose: base + ' 10 mg', rel: 'IR', kind: 'TABLET', color: 'WHITE', shape: 'ROUND', imprint, mm: 8 })
  const list = [pill('A', '250'), pill('B', '250;X'), pill('C', '77')]
  assert.equal(check(list[2], { stamp: '250', color: 'WHITE' }, list).answer, 'no')
  assert.equal(check(list[1], { stamp: '250', color: 'WHITE' }, list).answer, 'unknown')
})

test('one side of a two sided stamp never leaves the page without an answer', () => {
  const pill = (base, imprint, extra) => ({ base, dose: base + ' 10 mg', rel: 'IR', kind: 'TABLET', color: 'WHITE', shape: 'ROUND', imprint, mm: 8, ...extra })
  const [thyroid, opioid] = [pill('A', 'L16'), pill('B', 'M;0552')], list = [thyroid, opioid, pill('C', 'ZD;15'), pill('D', 'ZC;15')]
  const ask = (bottle, stamp) => { const r = check(bottle, { stamp, color: 'WHITE' }, list); return { ...r, ...words(r, bottle) } }
  assert.equal(ask(thyroid, 'L16').head, 'The stamp matches the bottle.')
  assert.equal(ask(thyroid, '0552').answer, 'no')
  assert.equal(ask(opioid, '0552').head, 'Turn the pill over.')
  for (const odd of ['zzz9', '', ' ']) assert.equal(ask(thyroid, odd).head, 'Can\'t tell.')
  assert.deepEqual(ask(list[2], 'ZD 15').near, [list[3]])
})

test('a yes waits when another medicine has the very same stamp in another color', () => {
  const pill = (base, color) => ({ base, dose: base + ' 10 mg', rel: 'IR', kind: 'TABLET', color, shape: 'ROUND', imprint: 'C55', mm: 8 })
  const [mine, other] = [pill('A', 'YELLOW'), pill('B', 'WHITE')], seen = { stamp: 'C55', color: 'YELLOW' }
  assert.deepEqual(check(mine, seen, [mine, other]).same, [other])
  assert.equal(check(mine, { ...seen, looked: true }, [mine, other]).answer, 'yes')
  assert.equal(check(mine, seen, [mine]).answer, 'yes')
})
