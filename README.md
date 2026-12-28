# Same Pill

**Which one is the heart pill?**

![Two yellow round pills side by side, one stamped AN 514 and one stamped HH210](shots/open.png)

One is for heart failure and one is for memory. Both are yellow and round, and they are 9 and 8 mm wide. Look for AN and you have the heart pill, until a vitamin on the same list says AN too.

![Three yellow pills with 514, HH210 and 361 circled](shots/moves.png)

A search can look up one pill. Which mark is safe to check depends on every other pill the person takes, and it changes when one is added. Same Pill works that out.

It can also stop the problem before the bottle is filled. Another maker sells the same heart medicine as a white oval, and FDA rates the two as interchangeable.

![The heart pill is now a white oval](shots/swap.png)

Same Pill looks at everything one person takes. For the pharmacy, it picks among the makers in stock so that fewer of that person's pills look alike. At home, it finds the look-alikes that are left and circles the one mark to check on each.

![Five pills with four look-alike pairs, then the same list with one pair after two maker changes](shots/pharmacy.png)

In a simulation on the medicine lists of 2,076 older adults, with two makers of each medicine in stock, 37% of people went home with look-alike pills. Picking one medicine at a time got that to 28%. Same Pill, looking at the whole list at once, got it to 23%. The strength and the maker of each medicine are drawn at random, because the survey doesn't record them. If size doesn't count and only color and shape do, it goes from 52% to 42%.

Try it at https://same-pill.vercel.app. It is not medical advice and no pharmacist has reviewed it.

## Run it

```
cd web && python3 -m http.server 8000
```

Open `http://localhost:8000/#sample` for a sample pill box. There is no server and no account. Your list stays in the browser.

## Why

It has happened. In 2005 [a case report in The Lancet](https://doi.org/10.1016/S0140-6736(05)66873-0) described a pill box holding a diabetes tablet in place of a blood pressure tablet. The two came from different makers and carried the same marks.

On the lists of 2,049 real people aged 65 and over who take two or more prescriptions, 39% had at least two pills with the same color and shape and within 2 mm in size. That comes from a rerun after we fixed the solver, and [TESTS.md](TESTS.md) has the first run too. The survey doesn't say the strength or the maker, so we draw those by how often Medicaid paid for each one in 2025. Seven other ways to draw them give 36% to 40%.

A changed look has a cost too. In [a study of 11,513 heart attack patients](https://doi.org/10.7326/M13-2381), people were more likely to stop a medicine after its pill changed color or shape. So Same Pill keeps the current maker unless a change removes a look-alike.

We don't know how many mistakes this prevents. Nobody has tested that.

## How it works

1. **Records.** `data/pills.py` reads color, shape, size and stamp out of the labels on DailyMed. `data/build.py` joins them to the FDA product list and the Orange Book, which gives 15,606 distinct prescription pills.
   `data/sides.py` reads which side of the pill each mark is on, for the 492 common pills whose label says so clearly.
2. **Fewest marks.** `web/lib/tell.js` looks for one mark no look-alike has, then for two. It allows for pills held upside down, worn stamps and characters that look the same, such as 0 and C. When nothing is safe it says so.
3. **Refills.** `web/lib/refill.js` says yes only when the drug, strength and release match, FDA rates the two as interchangeable where it has a rating, and no other medicine fits the stamp. If another medicine has the same stamp in a different color or shape, it shows that pill and asks before saying yes. If misreading a letter or two would make it another medicine, it says which one.
4. **Choosing makers.** `web/lib/shelf.js` searches every combination of the makers in stock for the one with the fewest look-alikes, then the fewest pills that change. It only swaps pills FDA rates as interchangeable, and a pill with no rating is never offered. It leaves alone medicines where a small change in dose can matter, such as levothyroxine, warfarin and seizure drugs, and controlled ones such as opioids. That list is in `web/lib/swap.js` and no pharmacist has reviewed it.
5. **One request.** For people whose pharmacy doesn't use it, `web/lib/swap.js` finds the single maker change that helps most and writes the sentence to read to the pharmacist.

## Tests

The refill check was scored on 5,121 cases that were saved before the tool saw them. In 4,245 of them the pill in the hand is the wrong one. The right answers come from RxNorm.

| Method | Wrong pill gets a yes | Right pill gets a no | No answer yet |
|---|---|---|---|
| Same Pill | 0 of 4,245 | 0.8% | 9.9% |
| Same stamp, color and shape | 32 of 4,245 | 4.7% | 0% |
| The same, if every match agrees | 22 of 4,245 | 4.7% | 1.2% |
| Same stamp | 84 of 4,245 | 4.7% | 0% |
| Same color, shape and size | 1,791 of 4,245 | 53.8% | 0% |

So matching three things against a list already gets close, and the refill check is the smaller part of this project. It pays for the zero by sending people to the pharmacist when it isn't sure. The pass marks were written before the first run. One rule changed after it, which moved the unanswered share from 9.0% to 9.9%. [TESTS.md](TESTS.md) has them, the results, and what the tool got wrong along the way. Two of those mistakes would have been dangerous. It also has a 24 question comparison with a chatbot, which did well.

```
node --test
node bench/exam.js
node bench/simple.js <lists>
node bench/traps.js
node bench/page.mjs http://localhost:8000/
```

`bench/traps.js` needs `data/pills.json`, which `data/build.py` makes from the raw files. `bench/page.mjs` clicks through the real page and needs playwright-core and Chrome.

## Related work

[Second Look](https://devpost.com/software/second-look-uoge01) checks a photo of a pill against its label. [Same Pill, New Look](https://github.com/perezamadorluisenrique-gif/same-pill-new-look) warns when a refill comes from a new maker and will look different, and it is a separate project despite the name. Both look at one medicine at a time. We didn't find a tool that picks makers by comparing all of one person's pills with each other.

## Limits

- The pharmacy numbers come from a simulation. Real shelves, prices and refill dates are not in it.
- Prescription pills only. Aspirin, Tylenol and vitamins aren't covered.
- Drawings come from written records. The letters may sit somewhere else on the real pill.
- It won't name a loose pill. Some different medicines share a stamp, and `data/shared-stamps.csv` lists the ones we read.
- A pharmacist should settle any doubt. Keep taking your medicine while you ask.

## Sources

DailyMed, the FDA National Drug Code Directory, the FDA Orange Book, Medicaid State Drug Utilization Data 2025, NHANES, and the NLM Pillbox file for grading. The typeface is Atkinson Hyperlegible Next from the Braille Institute.

Built with help from Claude.
