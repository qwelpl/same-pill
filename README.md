# Same Pill

Tells your own look-alike pills apart.

Add the medicines you take. If two of them look alike, Same Pill circles the fewest marks you need to look for and prints a card to keep with your pills. It also writes one request for the pharmacist, naming makers whose version wouldn't look like your other pills. When a refill looks different, it checks whether the new pill is really the same medicine.

![Two pairs of look-alike pills with one mark circled on each](shots/box.png)

## Run it

```
cd web && python3 -m http.server 8000
```

Open `http://localhost:8000/#sample` for a sample pill box. There is no server and no account. Your list stays in the browser.

## Why

On 2,049 lists of real people aged 65 and over, 39% had at least two pills with the same color and shape and within 2 mm in size. Those are odds, not photos. The survey says which medicines people take, and we draw the strength and maker by how often Medicaid paid for each one in 2025.

We don't know how many mistakes this prevents. Nobody has tested that.

## How it works

1. **Records.** `data/pills.py` reads color, shape, size and stamp out of the labels on DailyMed. `data/build.py` joins them to the FDA product list and the Orange Book, which gives 15,606 distinct prescription pills.
2. **Fewest marks.** `web/lib/tell.js` looks for one mark no look-alike has, then for two. It allows for pills held upside down, worn stamps and characters that look the same, such as 0 and C. When nothing is safe it says so.
3. **Refills.** `web/lib/refill.js` says yes only when the drug, strength and release match, FDA rates the two as interchangeable where it has a rating, and no other medicine fits the stamp.
4. **One request.** `web/lib/swap.js` tries every maker of every medicine on the list and picks the single change that leaves the fewest look-alikes.

## Tests

The pass marks were written before the first run. [TESTS.md](TESTS.md) has them, the results, and what the tool got wrong along the way. Two of those mistakes would have been dangerous.

```
node --test
node bench/traps.js
```

`bench/traps.js` needs `data/pills.json`, which `data/build.py` makes from the raw files.

## Limits

- Prescription pills only. Aspirin, Tylenol and vitamins aren't covered.
- Drawings come from written records. The letters may sit somewhere else on the real pill.
- It won't name a loose pill. Some different medicines share a stamp, and `data/shared-stamps.csv` lists the ones we read.
- A pharmacist should settle any doubt. Keep taking your medicine while you ask.

## Sources

DailyMed, the FDA National Drug Code Directory, the FDA Orange Book, Medicaid State Drug Utilization Data 2025, NHANES, and the NLM Pillbox file for grading. The typeface is Atkinson Hyperlegible Next from the Braille Institute.

Built with help from Claude.
