import assert from 'node:assert/strict'
import test from 'node:test'
import { own } from '../web/lib/own.js'
import { lookalikes } from '../web/lib/tell.js'

const weekly = { imprint: 'C7', color: 'YELLOW', shape: 'ROUND', kind: 'T', mm: 6, size: 6 }
const vitamin = more => own({ name: 'folic acid 400 mcg', color: 'YELLOW', second: '', shape: 'ROUND', one: 'n 5', two: '', mm: '', ...more })

test('a typed pill with no size is compared at any size', () => {
  assert.equal(lookalikes([weekly, vitamin()]).length, 2)
  assert.equal(lookalikes([weekly, vitamin({ mm: '7' })]).length, 2)
  assert.equal(lookalikes([weekly, vitamin({ mm: '12' })]).length, 0)
  assert.equal(lookalikes([weekly, vitamin({ color: 'WHITE' })]).length, 0)
})

test('a typed pill with no letters gets no mark', () => {
  const [w, v] = lookalikes([weekly, vitamin({ one: '' })])
  assert.deepEqual(w.tell.show, ['C7'])
  assert.equal(v.tell, null)
})

test('the strength comes out of the name', () => {
  const p = vitamin()
  assert.equal(p.name, 'Folic acid')
  assert.equal(p.base, 'FOLIC ACID')
  assert.deepEqual(p.amounts, [400])
})
