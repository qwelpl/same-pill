import test from 'node:test'
import assert from 'node:assert/strict'
import { fixed, oneRequest } from '../web/lib/swap.js'

const p = (dose, imprint, color, rx, more) => ({ base: dose, dose, imprint, color, rx, shape: 'ROUND', mm: 8, rel: 'IR', kind: 'T', ob: dose, te: 'AB', ...more })
const a = p('A 5 mg', 'A1', 'WHITE', 100), a2 = p('A 5 mg', 'A2', 'PINK', 50), a3 = p('A 10 mg', 'A3', 'BLUE', 900)
const b = p('B 5 mg', 'B1', 'WHITE', 100)
const shelf = [a, a2, a3, b]

test('finds the maker that ends the clash', () => {
  const r = oneRequest([a, b], shelf)
  assert.equal(r.best.from, a)
  assert.equal(r.best.left, 0)
  assert.deepEqual(r.best.makers.map(m => m.pill), [a2])
})
test('never offers another strength', () => assert.ok(!oneRequest([a, b], shelf).best.makers.some(m => m.pill === a3)))
test('says nothing when there is no clash', () => assert.equal(oneRequest([a2, b], shelf), null))
test('admits when no maker helps', () => assert.equal(oneRequest([b, a], [a, b]).best, null))
test('never offers a maker FDA has not rated', () => assert.equal(oneRequest([a, b], [a, { ...a2, ob: null, te: null }, b]).best, null))
test('leaves controlled medicines alone', () => {
  for (const base of ['BUTALBITAL + CAFFEINE', 'DIPHENOXYLATE + ATROPINE', 'PHENDIMETRAZINE', 'DIETHYLPROPION', 'SUVOREXANT', 'OXYCODONE', 'CLOZAPINE']) assert.ok(fixed({ base }), base)
})
