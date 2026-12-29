import { alike, lookalikes } from './tell.js'
import { rated } from './same.js'

const size = p => ({ ...p, size: p.size ?? p.mm })
const clashes = list => {
  let n = 0
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (alike(size(list[i]), size(list[j]))) n++
  return n
}

// Pills the stamp can't settle. One that isn't taken every day counts for more, since daily use can be deadly.
export const stuck = list => lookalikes(list.map(size)).filter(f => !f.tell).reduce((n, f) => n + (/METHOTREXATE/.test(f.pill.base) ? 10 : 1), 0)

// Never suggest a new maker for these. With the first group a small change in dose can matter,
// and asking for a certain maker of the second can look like drug seeking.
const DOSE = /CLOZAPINE|THYRO|LIOTHYRONINE|WARFARIN|DIGOXIN|LITHIUM|PHENYTOIN|CARBAMAZEPINE|CARBAZEPINE|VALPRO|LAMOTRIGINE|LEVETIRACETAM|BRIVARACETAM|TOPIRAMATE|ZONISAMIDE|GABAPENTIN|ETHOSUXIMIDE|METHSUXIMIDE|PERAMPANEL|CENOBAMATE|RUFINAMIDE|FELBAMATE|TIAGABINE|VIGABATRIN|PRIMIDONE|TACROLIMUS|CYCLOSPORINE|SIROLIMUS|EVEROLIMUS|MYCOPHENOL|AZATHIOPRINE|THEOPHYLLINE|METHOTREXATE|FLECAINIDE|PROPAFENONE|AMIODARONE|DRONEDARONE|SOTALOL|DOFETILIDE|DISOPYRAMIDE|QUINIDINE|MEXILETINE/
const WATCHED = /CODONE|MORPH|CODEINE|METHADONE|TAPENTADOL|TRAMADOL|MEPERIDINE|LEVORPHANOL|FENTANYL|BUPRENORPHINE|PENTAZOCINE|BUTORPHANOL|AMFETAMINE|AMPHETAMINE|METHYLPHENIDATE|ZEPAM|ZOLAM|CHLORDIAZEPOXIDE|CLORAZEPATE|CLOBAZAM|BARBITAL|BUTALBITAL|MEPROBAMATE|DIPHENOXYLATE|OPIUM|PHENDIMETRAZINE|DIETHYLPROPION|BENZPHETAMINE|OREXANT|TESTOSTERONE|OXANDROLONE|DRONABINOL|NABILONE|SOLRIAMFETOL|FENFLURAMINE|ZOLPIDEM|ZOPICLONE|ZALEPLON|CARISOPRODOL|PREGABALIN|LACOSAMIDE|MODAFINIL|PHENTERMINE|OXYBATE/
export const fixed = p => DOSE.test(p.base) || WATCHED.test(p.base)
export const OPIOID = /CODONE|MORPH|CODEINE|METHADONE|TAPENTADOL|TRAMADOL|MEPERIDINE|LEVORPHANOL|FENTANYL|BUPRENORPHINE|PENTAZOCINE|BUTORPHANOL/

// One request for the pharmacist: change this medicine to one of these makers. Fewest pills with
// no safe mark wins, then the fewest look-alikes, then the makers people are most often given, since those are the likeliest to be in stock.
export function oneRequest(list, pills, count = 3) {
  const now = clashes(list)
  if (!now) return null
  const unsafe = stuck(list)
  const options = []
  list.forEach((p, i) => {
    if (fixed(p)) return
    const same = pills.filter(q => q.rx > 0 && !q.repack && rated(p, q))
    const total = same.reduce((n, q) => n + q.rx, 0)
    const good = same.filter(q => q.rx >= total * 0.02).map(q => ({ pill: q, share: q.rx / total, left: clashes(list.with(i, q)), bad: unsafe && stuck(list.with(i, q)) }))
    const [top] = [...good].filter(g => g.left <= now).sort((a, b) => a.bad - b.bad || a.left - b.left)
    if (top && (top.left < now && top.bad <= unsafe || top.bad < unsafe)) {
      const { left, bad } = top
      const makers = good.filter(g => g.left === left && g.bad === bad).sort((a, b) => b.share - a.share)
      options.push({ from: p, left, bad, makers: makers.slice(0, count), share: makers.slice(0, count).reduce((n, g) => n + g.share, 0) })
    }
  })
  options.sort((a, b) => a.bad - b.bad || a.left - b.left || b.share - a.share)
  return { now, best: options[0] ?? null }
}
