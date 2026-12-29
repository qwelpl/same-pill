# Same Pill

**Grandma takes both of these every day. Which one is for her heart?**

![Two yellow round pills side by side, one faintly stamped AN 514 and one HH210](shots/open.png)

The other one is for memory. Mix them up, and she could miss one and take the other twice. Same Pill compares all the pills one person takes and circles the one mark to check on each.

![The same two pills with 514 circled on the heart pill and HH210 circled on the memory pill](shots/answer.png)

Her heart pill says 514. It says AN too, but AN is on 44 different medicines, so Same Pill skips it. When her doctor adds prescription folic acid, that pill also says AN, and 514 still works.

![Three yellow pills with 514, HH210 and 361 circled](shots/moves.png)

## At the pharmacy

A pharmacy can stop the mix-up before the bottle is filled, by picking a maker whose pill looks different. That needs the whole list too. Another maker sells her heart pill in white, but she already takes two white pills, so that swap still leaves four look-alike pairs. Same Pill tries every mix of the makers in stock and finds two swaps that leave one.

![Five pills with four look-alike pairs, then the same list with one pair after two maker changes](shots/pharmacy.png)

I picked this list to show the problem clearly. With the five most common makers it would start at two pairs, not four.

In a simulation on the medicine lists of 2,076 older adults, with two makers of each medicine in stock, 37% of people went home with look-alike pills. Checking the whole list first brought that to 23%. The gain comes from comparing the pills with each other more than from the search itself, since a simpler version that changes one medicine at a time until nothing helps gets to 24%. The strength and the maker of each medicine are drawn at random, because the survey doesn't record them. If size doesn't count and only color and shape do, it goes from 52% to 47%.

Try it at https://same-pill.vercel.app. It is not medical advice and no pharmacist has reviewed it.

## Run it

```
cd web && python3 -m http.server 8000
```

Open `http://localhost:8000/#sample` for a sample pill box. There is no server and no account. Your list stays in the browser.

## Why

In 2010 a skin doctor in India [reported a mix-up](https://doi.org/10.4103/2229-5178.73266) in one home. A 61 year old woman took methotrexate, and her pregnant daughter-in-law took folic acid. Both kinds of tablet were kept in the same cover, and they had the same size and color. The pregnant woman swallowed a methotrexate tablet, a medicine that can badly harm a pregnancy. A month later she lost the baby. The report can't prove the tablet was the cause.

It has happened inside a pill box too. In 2005 [a case report in The Lancet](https://doi.org/10.1016/S0140-6736(05)66873-0) described one that held a diabetes tablet in place of a blood pressure tablet.

From 2000 to 2012, US poison centers were told about [67,603 medication errors](https://doi.org/10.1080/15563650.2017.1337908) outside health care facilities that had serious results. Wrong doses, taking the wrong medicine and taking one twice were the common kinds, and heart medicines were involved most often. The study doesn't say how many of those pills looked alike.

Many people also know their pills only by how they look. In [a study of patients with high blood pressure](https://doi.org/10.1080/10810730.2013.825671), the ones who went by size, shape and color had worse blood pressure control and a greater risk of going to the hospital. That is a link, not proof of a cause.

On the lists of 2,049 real people aged 65 and over who take two or more prescriptions, 39% had at least two pills with the same color and shape and within 2 mm in size. That comes from a rerun after I fixed the solver, and [TESTS.md](TESTS.md) has the first run too. The survey doesn't say the strength or the maker, so I draw those by how often Medicaid paid for each one in 2025. Seven other ways to draw them give 36% to 40%.

A changed look has a cost too. In [a study of 11,513 heart attack patients](https://doi.org/10.7326/M13-2381), people were more likely to stop a medicine after its pill changed color or shape. So Same Pill keeps the current maker unless a change removes a look-alike. In the simulation 18.5% of pills changed their look at a refill. When a pharmacy always keeps the same maker if it can, that is 17.9%, and with the most common maker it is 28.2%.

I don't know how many mistakes this prevents. Nobody has tested that.

## How it works

1. **Records.** `data/pills.py` reads color, shape, size and stamp out of the labels on DailyMed. `data/build.py` joins them to the FDA product list and the Orange Book, which gives 15,606 distinct prescription pills.
   `data/sides.py` reads which side of the pill each mark is on, for the 492 common pills whose label says so clearly.
2. **Fewest marks.** `web/lib/tell.js` looks for one mark no look-alike has, then for two. It allows for pills held upside down, worn stamps and characters that look the same, such as 0 and C. When nothing is safe it says so.
3. **Choosing makers.** `web/lib/shelf.js` searches every combination of the makers in stock for the one with the fewest look-alikes, then the fewest pills that change. It only swaps pills FDA rates as interchangeable, and a pill with no rating is never offered. It leaves alone medicines where a small change in dose can matter, such as levothyroxine, warfarin and seizure drugs, and controlled ones such as opioids. That list is in `web/lib/swap.js` and no pharmacist has reviewed it.
4. **One request.** For people whose pharmacy doesn't use it, `web/lib/swap.js` finds the single maker change that helps most and writes the sentence to read to the pharmacist.

## Tests

`node --test` covers the rules. The rest measure how well it works.

| Question | Result |
|---|---|
| Marks that turned out to be on the look-alike too, checked by a second program | 0 |
| Look-alike pills given a mark, on lists it had not seen | 97.6% |
| The first mark on a pill, if you just use that, is also on the look-alike or one misread letter away | 13.3% |
| People with look-alikes after the pharmacy step, simulated | 37% down to 23% |

There is also a small checker for refills, linked at the bottom of the page. It never said yes to a wrong pill in 4,245 tries, and it pays for that by giving no answer 9.9% of the time. [TESTS.md](TESTS.md) has those results, the pass marks I wrote first, and everything the tool got wrong along the way.

```
node --test
node bench/exam.js
node bench/simple.js <lists>
node bench/traps.js
node bench/page.mjs http://localhost:8000/
node bench/access.mjs http://localhost:8000/
```

`bench/traps.js` needs `data/pills.json`, which `data/build.py` makes from the raw files. `bench/access.mjs` walks every screen with only the keyboard and checks that each button has a name and every word has enough contrast to read. `bench/page.mjs` clicks through the real page, including on a phone with the largest text. Both need playwright-core and Chrome.

## Related work

[Second Look](https://devpost.com/software/second-look-uoge01) checks a photo of a pill against its label. [Same Pill, New Look](https://github.com/perezamadorluisenrique-gif/same-pill-new-look) warns when a refill comes from a new maker and will look different, and it is a separate project despite the name. Both look at one medicine at a time.

The idea that look-alikes should be judged across a whole list isn't new. [Momo and others](https://www.imrpress.com/journal/Pharmazie/74/5/10.1691/ph.2019.8924) scored how alike blister sheets look in Japan and found similar ones for 18% of the cancer patients they checked. [A US pharmacy board column](https://nabp.pharmacy/?p=462364) tells pharmacies to consider buying one of two products from another maker when their bottles look alike on the shelf. I didn't find a tool that picks makers by comparing all of one person's pills with each other.

## Limits

- The pharmacy numbers come from a simulation. Real shelves, prices and refill dates are not in it.
- Prescription pills only. Aspirin, Tylenol and store-bought vitamins aren't covered.
- Drawings come from written records. The letters may sit somewhere else on the real pill.
- It won't name a loose pill. Some different medicines share a stamp, and `data/shared-stamps.csv` lists the ones I read.
- A pharmacist should settle any doubt. Keep taking your medicine while you ask.

## Sources

DailyMed, the FDA National Drug Code Directory, the FDA Orange Book, Medicaid State Drug Utilization Data 2025, NHANES, and the NLM Pillbox file for grading. The typeface is Atkinson Hyperlegible Next from the Braille Institute.

Built with help from Claude.
