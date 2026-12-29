// Can the page be used without a mouse, and can its words be read? Checks every screen in a real browser.
// usage: PLAYWRIGHT=<path to playwright-core> CHROME=<path to chrome> node bench/access.mjs http://localhost:8000/
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core')
const browser = await chromium.launch({ executablePath: process.env.CHROME })
const page = await browser.newPage({ reducedMotion: 'reduce' })

// Tab until the thing is focused, then press Enter.
async function press(sel) {
  for (let i = 0; i < 80; i++) {
    if (await page.evaluate(s => document.activeElement?.matches(s), sel)) {
      const ring = await page.evaluate(() => parseFloat(getComputedStyle(document.activeElement).outlineWidth))
      assert.ok(ring >= 3, `${sel} shows no focus ring`)
      return page.keyboard.press('Enter')
    }
    await page.keyboard.press('Tab')
  }
  assert.fail(`${sel} can't be reached with Tab`)
}

// WCAG AA wants 4.5 to 1, or 3 to 1 for large words. Buttons and links need a name and 24 px of height.
const problems = () => page.evaluate(() => {
  const rgb = c => c.match(/[\d.]+/g).map(Number)
  const light = c => { const [r, g, b] = c.slice(0, 3).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
  const behind = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] !== 0) return c } return [255, 255, 255] }
  const out = []
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg, script, style, option') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const s = getComputedStyle(e), box = e.getBoundingClientRect()
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) {
      const [a, b] = [light(rgb(s.color)), light(behind(e))], ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
      const size = parseFloat(s.fontSize)
      if (ratio < (size >= 24 || size >= 18.66 && s.fontWeight >= 700 ? 3 : 4.5)) out.push(`${ratio.toFixed(1)} to 1: ${e.innerText.slice(0, 40)}`)
    }
    if (e.matches('button, a, input, select, summary')) {
      const name = e.getAttribute('aria-label') || e.innerText || e.labels?.[0]?.innerText || e.title
      if (!name?.trim()) out.push(`no name: ${e.outerHTML.slice(0, 80)}`)
      if (box.height < 24 && !e.closest('label, p')) out.push(`${Math.round(box.height)} px tall: ${name}`)
    }
  }
  return out
})
const look = async name => { await page.waitForTimeout(700); const bad = await problems(); assert.deepEqual(bad, [], name) }

await page.goto(process.argv[2])
await page.waitForSelector('#home h2')
await look('opening')
await press('[data-guess="-1"]'); await look('wrong guess')
await press('[data-step="2"]'); await press('[data-guess="3"]'); await look('right guess')
await press('#home [data-tab=box]'); await look('no pills yet')
await press('#sample'); await page.waitForSelector('[data-drop="3"]'); await look('my pills')
await press('#card summary'); await look('card')
await press('#timed'); await page.keyboard.press('Space'); await page.waitForSelector('[data-time]'); await look('card with times')
await press('nav [data-tab=counter]'); await look('pharmacy')
await press('footer [data-tab=about]'); await look('about')
console.log('works without a mouse, and every word passes the contrast check')
await browser.close()
