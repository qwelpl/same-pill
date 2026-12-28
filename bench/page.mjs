// Clicks through the real page, the way a person would. usage: node bench/page.mjs <address of the page>
// needs playwright-core and Chrome
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core')
const browser = await chromium.launch({ executablePath: process.env.CHROME })
const page = await browser.newPage()
const errors = []
page.on('pageerror', e => errors.push(e.message))
await page.goto(process.argv[2])
await page.waitForSelector('#guess h2')

const bottle = async text => { await page.fill('#bottle', text); await page.locator('#bottles li[data-i]').first().click() }
const check = async (stamp, color = '', shape = '') => {
  await page.fill('#stamp', stamp)
  assert.equal(await page.innerText('#answer'), '', 'the old answer is still up')
  await page.selectOption('#color', color)
  await page.selectOption('#shape', shape)
  await page.click('#ask')
  return page.innerText('#answer')
}
await page.click('[data-tab=refill]')
await bottle('levothyroxine 50 lupin')
assert.match(await check('L16', 'WHITE', 'ROUND'), /Look again[^]*Valsartan/)
await page.click('#none')
assert.match(await page.innerText('#answer'), /matches the bottle/)
assert.match(await check('0552', 'WHITE', 'ROUND'), /not what the bottle says/)
assert.match(await check('zzz9'), /Can't tell/)
assert.match(await check(''), /Can't tell/)
await bottle('clopidogrel 75 sun')
assert.match(await check('894', 'PINK'), /Turn the pill over/)
await page.click('#none')
assert.match(await page.innerText('#answer'), /matches the bottle/)
assert.match(await check('894 5', 'PINK'), /not what the bottle says/)
await bottle('trazodone 50 pliva')
assert.match(await check('PLIVA', 'YELLOW', 'ROUND'), /only part of a stamp/)
await bottle('topiramate 50 zydus')
assert.match(await check('ZD 15', 'WHITE', 'ROUND'), /ZC 15 is Paroxetine/)

await bottle('paroxetine 10 aurolife')
assert.match(await check('C55', 'YELLOW', 'OVAL'), /Look again[^]*Clozapine 50 mg/)
await page.click('#none')
assert.match(await page.innerText('#answer'), /matches the bottle/)

await page.click('[data-tab=box]')
const found = async text => { await page.fill('#find', text); return page.innerText('#hits') }
assert.match(await found('hctz'), /Hydrochlorothiazide/)
assert.match(await found('amlodopine 5mg'), /^\D*Amlodipine 5 mg|Amlodipine 5 mg/)
assert.match(await found('lamisal'), /Terbinafine/)
assert.match(await found('metropolol 50'), /Metoprolol[^]*50 mg/)
assert.match(await found('xanex'), /Alprazolam/)
assert.doesNotMatch(await found('acetaminophen 500'), /Codeine/)
assert.match(await found('clonipin'), /Did you mean[^]*Clonazepam/)
for (const shop of ['tylenol', 'ibuprofen 200', 'acetaminophen 500']) assert.match(await found(shop), /Shop-bought/)
await page.fill('#find', '')
await page.click('#sample')
assert.match(await page.innerText('#groups'), /These 4 look alike/)
assert.match(await page.innerText('#request'), /3 look-alike pairs instead of 6/)
assert.deepEqual(errors, [])
console.log('page works')
await browser.close()
