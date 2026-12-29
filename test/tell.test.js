import test from 'node:test'
import assert from 'node:assert/strict'
import { alike, clearance, flipped, lookalikes, marks, nearColor, tell } from '../web/lib/tell.js'

const pill = (imprint, more) => ({ imprint, color: 'WHITE', shape: 'ROUND', size: '8 mm', ...more })

test('splits a stamp into marks', () => assert.deepEqual(marks('IG274;10;mg'), ['IG274', '10', 'MG']))

test('picks a mark the other pill does not have', () => {
  const t = tell(pill('LU;Z55'), [pill('LU;J61')])
  assert.deepEqual(t.marks, ['Z55'])
})

test('6 and 9 are the same mark upside down', () => {
  assert.equal(flipped('6'), '9')
  assert.equal(clearance('6', '9'), 0)
  assert.equal(tell(pill('6'), [pill('9')]), null)
})

test('a mark hidden inside a longer one does not count', () =>
  assert.equal(tell(pill('5'), [pill('54 5')]), null))

test('O and 0 alone are not enough', () =>
  assert.equal(tell(pill('O1'), [pill('01')]), null))

test('identical stamps are refused', () =>
  assert.equal(tell(pill('A;1'), [pill('A;1')]), null))

test('uses two marks when no single one works', () => {
  const t = tell(pill('A;7'), [pill('A;4'), pill('K;7')])
  assert.equal(t.marks.length, 2)
})

test('skips a mark that many medicines share', () => {
  const often = { AN: 44, 514: 3 }
  assert.deepEqual(tell(pill('AN;514', { often }), [pill('HH210')]).marks, ['514'])
  assert.deepEqual(tell(pill('AN;514', { often }), [pill('5140')]).marks, ['AN'])
})

test('skips a mark that is on another pill in the list', () => {
  const red = pill('88', { color: 'RED' })
  assert.deepEqual(lookalikes([pill('88;KL'), pill('T4'), red])[0].tell.marks, ['KL'])
})

test('says when a pill that looks different carries the same mark', () => {
  const heart = pill('AN;514', { color: 'YELLOW' }), memory = pill('HH210', { color: 'YELLOW' }), folic = pill('AN;361', { color: 'YELLOW' }), thyroid = pill('JSP;514')
  const found = lookalikes([heart, memory, folic, thyroid])
  assert.deepEqual(found.map(f => f.also), [[thyroid], [], []])
})

test('warns about colors that are close', () => {
  assert.ok(nearColor(pill('A', { color: 'PINK' }), pill('B', { color: 'ORANGE' })))
  assert.ok(!nearColor(pill('A', { color: 'PINK' }), pill('B', { color: 'PINK' })))
  assert.ok(!nearColor(pill('A', { color: 'PINK' }), pill('B', { color: 'WHITE' })))
})

test('blank stamps are refused', () => assert.equal(tell(pill(''), [pill('A')]), null))

test('size gap over 2 mm is not a look-alike', () => {
  assert.ok(alike(pill('A'), pill('B', { size: '10 mm' })))
  assert.ok(!alike(pill('A'), pill('B', { size: '11 mm' })))
})

test('only pills with a twin are listed', () => {
  const found = lookalikes([pill('A'), pill('K'), pill('T', { color: 'PINK' })])
  assert.equal(found.length, 2)
})

test('shows the mark the way it is stamped', () => {
  assert.deepEqual(tell(pill('WEST-WARD;939'), [pill('I8')]).show, ['WEST-WARD'])
  assert.deepEqual(tell(pill('M;2.5'), [pill('M;5')]).show, ['2.5'])
})
test('a yellow to orange tablet can look like a yellow one, but a two-color capsule is its own look', () => {
  const p = (color, kind) => ({ color, kind, shape: 'ROUND', size: 8 })
  assert.ok(alike(p('ORANGE;YELLOW', 'T'), p('YELLOW', 'T')))
  assert.ok(!alike(p('ORANGE;YELLOW', 'C'), p('YELLOW', 'C')))
})

test('a lone I is not a mark on its own', () => {
  assert.deepEqual(tell(pill('I;5'), [pill('M;23')]).marks.length > 1 || tell(pill('I;5'), [pill('M;23')]).marks[0] !== 'I', true)
})

test('two letters the record split up are shown together or not at all', () => {
  assert.deepEqual(tell(pill('U;L;15'), [pill('M;7')]).show, ['15'])
  assert.deepEqual(tell(pill('U;L'), [pill('M;7')]).show, ['U', 'L'])
})
