// Put the drawn questions to Same Pill and to a chatbot that can search the web.
// usage: node bench/ask.mjs <model>, needs the claude command
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { check } from '../web/lib/refill.js'

const model = process.argv[2]
const pills = JSON.parse(readFileSync('data/pills.json'))
const questions = JSON.parse(readFileSync('bench/questions.json'))
const cwd = mkdtempSync(tmpdir() + '/ask-')

const chat = q => new Promise(done => {
  const text = `My prescription bottle says ${q.says}. The refill I just got looks different. It is ${q.color.toLowerCase().replace(';', ' and ')}, ${q.shape.toLowerCase()}, about ${q.mm} mm, and it is stamped "${q.stamp.replaceAll(';', '" and "')}". Is it the medicine on my bottle? Search the web if it helps. Start your reply with one word, yes, no or unsure. Then say what the pill is in one sentence.`
  const run = spawn('claude', ['-p', text, '--model', model, '--setting-sources', 'project', '--strict-mcp-config', '--tools', 'WebSearch,WebFetch', '--allowedTools', 'WebSearch,WebFetch', '--no-session-persistence', '--output-format', 'json'], { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
  let out = ''
  run.stdout.on('data', d => { out += d })
  run.on('close', () => { try { const r = JSON.parse(out); done({ text, reply: r.result, turns: r.num_turns, seconds: Math.round(r.duration_ms / 1000), model: Object.keys(r.modelUsage ?? {}) }) } catch { done({ text, reply: 'FAILED ' + out.slice(0, 200) }) } })
})

const tool = q => check(pills.find(p => p.setid + '|' + p.imprint === q.bottle), { stamp: q.stamp, color: q.color, shape: q.shape }, pills).answer
if (process.argv[3] === 'tool') {
  const f = `bench/answers-${model}.json`
  const rows = JSON.parse(readFileSync(f)).map(r => ({ ...r, tool: tool(r) }))
  for (const r of rows) console.log(r.right.padEnd(8), 'tool', r.tool.padEnd(8), 'chatbot', r.said.padEnd(7), r.says.slice(0, 50), '|', r.stamp)
  writeFileSync(f, JSON.stringify(rows, null, 1))
  process.exit()
}

const rows = []
const next = async () => {
  for (let q; (q = questions[rows.length]);) {
    const row = { ...q }
    rows.push(row)
    row.tool = tool(q)
    Object.assign(row, await chat(q))
    row.said = row.reply.toLowerCase().match(/yes|no\b|unsure/)?.[0] ?? '?'
    console.log(q.right.padEnd(8), 'tool', row.tool.padEnd(8), 'chatbot', row.said.padEnd(7), q.says.slice(0, 50), '|', q.stamp)
    writeFileSync(`bench/answers-${model}.json`, JSON.stringify(rows, null, 1))
  }
}
await Promise.all([next(), next(), next()])
