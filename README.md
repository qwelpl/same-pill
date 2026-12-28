# Same Pill

**One of these is her thyroid pill. The other is an opioid. Which one should she take this morning?**

![Two white round pills side by side, one stamped L16 and one stamped 0552](shots/open.png)

Both are sold in the US. Both are white, round and 6 mm wide. The stamp is how you tell them apart. A label may describe the pill in its own bottle, but it doesn't compare it with everything else you take.

Same Pill finds the look-alikes among the pills you take, circles the one mark to check on each, and prints a card to keep with them.

![The same two pills with L16 and 0552 circled in red](shots/circled.png)

It also gives you one request to read to the pharmacist, and checks a refill that suddenly looks different.

## Run it

```
cd web && python3 -m http.server 8000
```

Open `http://localhost:8000/#sample` for a sample pill box. There is no server and no account. Your list stays in the browser.

## Why

It has happened. In 2005 [a case report in The Lancet](https://doi.org/10.1016/S0140-6736(05)66873-0) described a pill box holding a diabetes tablet in place of a blood pressure tablet. The two came from different makers and carried the same marks.

On the lists of 2,049 real people aged 65 and over who take two or more prescriptions, 39% had at least two pills with the same color and shape and within 2 mm in size. That comes from a rerun after we fixed the solver, and [TESTS.md](TESTS.md) has the first run too. Those are odds, not photos. The survey says which medicines people take, and we draw the strength and maker by how often Medicaid paid for each one in 2025.

We don't know how many mistakes this prevents. Nobody has tested that.

## How it works

1. **Records.** `data/pills.py` reads color, shape, size and stamp out of the labels on DailyMed. `data/build.py` joins them to the FDA product list and the Orange Book, which gives 15,606 distinct prescription pills.
   `data/sides.py` reads which side of the pill each mark is on, for the 492 common pills whose label says so clearly.
2. **Fewest marks.** `web/lib/tell.js` looks for one mark no look-alike has, then for two. It allows for pills held upside down, worn stamps and characters that look the same, such as 0 and C. When nothing is safe it says so.
3. **Refills.** `web/lib/refill.js` says yes only when the drug, strength and release match, FDA rates the two as interchangeable where it has a rating, and no other medicine fits the stamp. If another medicine has the same stamp in a different color or shape, it shows that pill and asks before saying yes. If misreading a letter or two would make it another medicine, it says which one.
4. **One request.** `web/lib/swap.js` tries every maker of every medicine on the list and picks the single change that leaves the fewest look-alikes. It leaves out medicines where a small change in dose can matter, such as levothyroxine, warfarin and seizure drugs, and controlled ones such as opioids. The list is in the code and no pharmacist has reviewed it.

## Tests

The pass marks were written before the first run. [TESTS.md](TESTS.md) has them, the results, and what the tool got wrong along the way. Two of those mistakes would have been dangerous. It also has a 24 question comparison with a chatbot, which did well.

```
node --test
node bench/traps.js
node bench/page.mjs http://localhost:8000/
```

`bench/traps.js` needs `data/pills.json`, which `data/build.py` makes from the raw files. `bench/page.mjs` clicks through the real page and needs playwright-core and Chrome.

## Limits

- Prescription pills only. Aspirin, Tylenol and vitamins aren't covered.
- Drawings come from written records. The letters may sit somewhere else on the real pill.
- It won't name a loose pill. Some different medicines share a stamp, and `data/shared-stamps.csv` lists the ones we read.
- A pharmacist should settle any doubt. Keep taking your medicine while you ask.

## Sources

DailyMed, the FDA National Drug Code Directory, the FDA Orange Book, Medicaid State Drug Utilization Data 2025, NHANES, and the NLM Pillbox file for grading. The typeface is Atkinson Hyperlegible Next from the Braille Institute.

Built with help from Claude.
