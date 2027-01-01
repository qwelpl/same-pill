// Plays the story in stage.html, with the real app in a frame, and saves it as a video.
// usage: node video/record.mjs <out.mp4> <music.wav or a folder of spoken lines as .wav>
// Without a voice it runs on the text on screen, with music from music.py.
// needs playwright-core, Chrome and ffmpeg, and `python3 -m http.server 8148` in the repo folder
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'

const [out, sound] = process.argv.slice(2)
const voice = sound.endsWith('.wav') ? null : sound
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core')
const lines = JSON.parse(readFileSync(new URL('lines.json', import.meta.url)))
const tmp = mkdtempSync(tmpdir() + '/samepill-')
const wait = ms => new Promise(r => setTimeout(r, ms))
const length = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])

const browser = await chromium.launch({ executablePath: process.env.CHROME })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
page.on('pageerror', e => console.log('page error', e.message))
await page.goto('http://127.0.0.1:8148/video/stage.html')
await page.waitForFunction(() => window.ready && window.app().document.querySelector('#home h2'))
const at = (f, ...a) => page.evaluate(([f, a]) => window[f](...a), [f, a])

const frames = []
const cdp = await page.context().newCDPSession(page)
cdp.on('Page.screencastFrame', f => {
  const file = `${tmp}/${String(frames.length).padStart(5, '0')}.jpg`
  writeFileSync(file, Buffer.from(f.data, 'base64'))
  frames.push([file, f.metadata.timestamp])
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId })
})
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 })

const add = async (text, stamp) => {
  await at('type', '#find', text)
  await wait(250)
  await page.evaluate(s => [...app().document.querySelectorAll('#hits li[data-i]')].find(l => l.innerText.trim().endsWith('Stamped ' + s)).click(), stamp)
  await wait(350)
}

const doing = {
  open: async () => { await at('pick', 1); await at('hide', true); await at('show', 'tray') },
  happened: async () => at('show', 'happened'),
  mark: async () => { await at('show', 'tray'); await wait(3500); await at('hide', false) },
  name: async () => at('show', 'name'),
  reports: async () => at('show', 'reports'),
  groups: async () => {
    await page.evaluate(() => { app().document.querySelector('nav [data-tab=box]').click(); app().scrollTo(0, 0) })
    await at('show', 'app')
    await wait(500)
    await add('methotrexate c7', 'C7')
    await add('folic acid c3', 'C3')
    await add('pantoprazole 97', '97')
    await add('atorvastatin 20', '20')
    await at('look', '#groups')
  },
  card: async () => { await page.evaluate(() => { app().document.querySelector('#card').open = true }); await at('look', '#card > div') },
  lee: async () => at('show', 'lee'),
  changed: async () => {
    await at('show', 'app')
    await at('look', '#card .first', 60)
    await wait(3800)
    await at('type', '#card [data-use]', 'arthritis')
    await wait(500)
    await page.evaluate(() => { app().document.activeElement.blur() })
  },
  found: async () => at('show', 'found'),
  compare: async () => at('show', 'compare'),
  distance: async () => at('show', 'distance'),
  search: async () => at('show', 'search'),
  // Two pills with the same letters. Both labels say round, yellow and C7.
  same: async () => {
    await page.evaluate(() => {
      const d = app().document
      while (d.querySelectorAll('[data-drop]').length > 1) [...d.querySelectorAll('[data-drop]')].at(-1).click()
      app().scrollTo(0, 0)
    })
    await at('show', 'app')
    await wait(900)
    await add('doxazosin c7', 'C7')
    await at('look', '#groups')
    await wait(4200)
    await page.evaluate(() => { app().document.querySelector('#request').open = true })
    await at('look', '#request')
  },
  counter: async () => {
    await page.evaluate(() => app().document.querySelector('nav [data-tab=counter]').click())
    await at('show', 'app')
    await wait(200)
    await at('look', '#fill', 96)
  },
  end: async () => at('show', 'end')
}
const hold = { end: 3 }

const spoken = []
for (const { id, show, seconds } of lines) {
  const wav = `${voice}/${id}.wav`, text = show
  const secs = voice ? length(wav) + 0.25 + (hold[id] ?? 0.45) : seconds
  const start = Date.now()
  await at('say', text)
  const act = doing[id]?.()
  spoken.push([wav, start / 1000 + 0.25, text, secs])
  await Promise.all([act, wait(secs * 1000)])
}
await cdp.send('Page.stopScreencast')
const stop = Date.now() / 1000
await browser.close()

// frames sometimes arrive out of order
frames.sort((a, b) => a[1] - b[1])
const zero = frames[0][1]
writeFileSync(tmp + '/list.txt', frames.map(([f, t], i) => `file '${f}'\nduration ${((frames[i + 1]?.[1] ?? stop) - t).toFixed(4)}`).join('\n') + `\nfile '${frames.at(-1)[0]}'`)
const stamp = s => new Date(s * 1000).toISOString().slice(11, 23).replace('.', ',')
const total = stop - zero
const picture = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', tmp + '/list.txt']
// The last picture has no length of its own, so hold it until the sound ends.
const encode = ['-r', '30', '-vf', 'fps=30,tpad=stop_mode=clone:stop_duration=10', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(total), '-movflags', '+faststart', out]
if (voice) {
  writeFileSync(out.replace(/\.mp4$/, '.srt'), spoken.map(([w, t, text], i) => `${i + 1}\n${stamp(t - zero)} --> ${stamp(t - zero + length(w))}\n${text}\n`).join('\n'))
  execFileSync('ffmpeg', [...picture, ...spoken.flatMap(([w]) => ['-i', w]),
    '-filter_complex', spoken.map(([, t], i) => `[${i + 1}]adelay=${Math.max(0, Math.round((t - zero) * 1000))}:all=1[a${i}]`).join(';') + ';' + spoken.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${spoken.length}:normalize=0,loudnorm=I=-16:TP=-1.5[a]`,
    '-map', '0:v', '-map', '[a]', ...encode])
} else {
  execFileSync('ffmpeg', [...picture, '-i', sound, '-af', 'volume=-0.6dB', ...encode])
}
rmSync(tmp, { recursive: true })
console.log(frames.length, 'frames', total.toFixed(1), 's')
