import test from 'node:test'
import assert from 'node:assert/strict'
import { choose, clashes } from '../web/lib/shelf.js'

const pill = (base, color, app = 'x', mm = 8) => ({ base, dose: base + ' 10 mg', rel: 'IR', kind: 'TABLET', color, shape: 'ROUND', imprint: 'A', mm, rx: 9, app })

test('picks the maker that does not look like the other pill', () => {
  const a = pill('A', 'WHITE'), b1 = pill('B', 'WHITE'), b2 = pill('B', 'BLUE')
  assert.deepEqual(choose([[a], [b1, b2]]).picks, [a, b2])
})

test('leaves risky medicines on the usual maker, even when it would help', () => {
  const a = pill('A', 'WHITE'), w = pill('WARFARIN', 'WHITE'), other = pill('WARFARIN', 'BLUE')
  assert.deepEqual(choose([[a], [w, other]]).picks, [a, w])
})

test('keeps the look someone knows when nothing is gained by changing it', () => {
  const a = pill('A', 'WHITE'), b1 = pill('B', 'PINK'), b2 = pill('B', 'BLUE')
  assert.deepEqual(choose([[a], [b1, b2]], [a, b2]).picks, [a, b2])
  const twin = pill('B', 'BLUE', 'y')
  assert.deepEqual(choose([[a], [twin, b2]], [a, b2]).picks, [a, b2])
})

test('never changes a pill when only the size was close', () => {
  const a = pill('A', 'WHITE', 'x', 8), b1 = pill('B', 'WHITE', 'x', 14), b2 = pill('B', 'BLUE', 'x', 14)
  assert.deepEqual(choose([[a], [b1, b2]], [a, b1]).picks, [a, b1])
  assert.deepEqual(choose([[a], [b1, b2]]).picks, [a, b2])
})

test('finds as few look-alikes as trying every combination', () => {
  let s = 7
  const r = n => (s = s * 48271 % 2147483647) % n
  const every = c => c.length ? every(c.slice(1)).flatMap(rest => c[0].map(p => [p, ...rest])) : [[]]
  for (let k = 0; k < 400; k++) {
    const c = Array.from({ length: 2 + r(5) }, (_, i) => Array.from({ length: 1 + r(3) }, () => pill('M' + i, ['WHITE', 'BLUE', 'PINK'][r(3)], 'x', 6 + r(5))))
    assert.equal(clashes(choose(c).picks), Math.min(...every(c).map(l => clashes(l))))
  }
})

test('changes a maker to give a pill a safe mark', () => {
  const a = { ...pill('METHOTREXATE', 'YELLOW'), imprint: 'L2' }, b1 = { ...pill('B', 'YELLOW'), imprint: 'EP;127' }, b2 = { ...pill('B', 'YELLOW', 'y'), imprint: 'C3' }
  assert.deepEqual(choose([[a], [b1, b2]], [a, b1]).picks, [a, b2])
})
