import test from 'node:test'
import assert from 'node:assert/strict'
import { oneRequest } from '../web/lib/swap.js'

test('never asks for a new maker of a medicine where that is risky', () => {
  const pill = (base, imprint, color, maker) => ({ base, dose: base + ' 10 mg', rel: 'IR', kind: 'TABLET', color, shape: 'ROUND', imprint, mm: 8, rx: 5000, ob: base + '|TABLET|10', te: 'AB', app: maker, like: '', makers: [maker] })
  for (const base of ['CARBAMAZEPINE', 'OXCARBAZEPINE', 'PRIMIDONE', 'AMIODARONE', 'SOTALOL', 'LEVOTHYROXINE', 'WARFARIN', 'MYCOPHENOLATE', 'OXYCODONE', 'MEPERIDINE', 'LORAZEPAM']) {
    const mine = [pill(base, 'A1', 'WHITE', 'one'), pill('WARFARIN', 'B2', 'WHITE', 'one')]
    assert.equal(oneRequest(mine, [...mine, pill(base, 'A9', 'BLUE', 'two'), pill('WARFARIN', 'B9', 'GREEN', 'two')]).best, null, base)
  }
  const usual = [pill('AMLODIPINE', 'A1', 'WHITE', 'one'), pill('WARFARIN', 'B2', 'WHITE', 'one')]
  assert.equal(oneRequest(usual, [...usual, pill('AMLODIPINE', 'A9', 'BLUE', 'two')]).best.from, usual[0])
})
