# Same Pill

**It's Tuesday, and you're getting out Grandma's pills. Is this her daily vitamin?**

![One yellow round pill, faintly stamped C7](shots/open.png)

No. This is methotrexate, her arthritis pill, and she takes it once a week. Taking it every day by mistake can kill her. Her daily vitamin, folic acid, is yellow and round too.

![The two yellow pills side by side with C7 circled on methotrexate and C3 circled on folic acid](shots/answer.png)

Same Pill compares all the pills one person takes, finds the ones that look alike, and circles the one mark to check on each. For methotrexate it also says to take it once a week unless the label says otherwise, and to keep it in its own bottle, out of the daily pill box. Both lines go on the printed card. You can also add a line for the time each pill is taken, copied from the bottle label. A weekly pill asks for the day too. A brand pill shows both names, such as linaclotide, sold as Linzess.

![Four pills in two look-alike pairs, each with its mark circled, and a warning that methotrexate is taken once a week](shots/box.png)

## This has happened

In 2019 someone in the US took methotrexate every day and folic acid every Monday, the wrong way round. They had low platelets and went to the hospital. That is [a report to FDA](https://api.fda.gov/drug/event.json?search=safetyreportid:16887039), filed under "product appearance confusion". A report doesn't prove the cause.

It isn't the only one. Every US report like it that names exactly two medicines, both of them pills in these records, makes 58 pairs. By Same Pill's rule those pairs are look-alikes 15.4% of the time, averaged over makers, against 7.7% when the same medicines are paired at random. None of 10,000 shuffles scored as high. The pass mark was written before the run, and [TESTS.md](TESTS.md) has the details.

The [official label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=04a95db9-a124-4b97-bd71-1c37a6b3b0c8) says methotrexate tablets taken daily by mistake "have resulted in death". There are many reasons people take it too often. One that was reported to the Institute for Safe Medication Practices is [a mix-up with folic acid](https://nabp.pharmacy/wp-content/uploads/2023/06/August-2021-Missouri-State-Newsletter.pdf), because both are round yellow tablets. The two are often prescribed together, since folic acid makes methotrexate easier to take. In [a study of 2,467 US veterans over 65](https://pmc.ncbi.nlm.nih.gov/articles/PMC5158188/) who started low dose methotrexate, all but 27% got folic acid from the same pharmacy system within 30 days.

It isn't one unlucky pair. Take every maker of the 2.5 mg methotrexate tablet that Medicaid paid for in 2025 and every maker of the 1 mg folic acid tablet, weighted by how common each one is. About 6 in 10 mixes have the same color and shape and are within 2 mm. The weekly pill is usually the smaller one by 2 mm, which you can see side by side but not with one pill in your hand. If only pills within 1 mm count, almost none of the mixes match. For 6 in 100 mixes there is no safe mark, and Same Pill says so and looks for a folic acid maker that would give one.

## The whole list

Other pills look alike too. On the lists of 2,049 real people aged 65 and over who take two or more prescriptions, 39% had at least two pills with the same color and shape and within 2 mm in size. Counting only pills of the same size in whole millimeters, it is 14%. Same Pill found a mark for 97.6% of those pills. The solver had changed after its first run on those lists, so at the end it was frozen and run once on 2,689 people from older surveys. There it was 98.1%. A second program that shares no code with it found none of the marks on the other pill.

The survey doesn't say the strength or the maker, so those are drawn by how often Medicaid paid for each one in 2025. Seven other ways to draw them give 36% to 40%. The 39% comes from a rerun after the solver was fixed, and [TESTS.md](TESTS.md) has the first run too.

## At the pharmacy

A pharmacy can stop some mix-ups before the bottle is filled, by picking a maker whose pill looks different. Same Pill tries every mix of the makers in stock and shows the one with the fewest look-alikes. The wrong maker can make things worse. One company's pantoprazole is round and yellow, so it would join the pair at the top of this page. Same Pill leaves methotrexate alone, because a small change can matter with it. No maker of folic acid fixes that pair either, since they are all yellow and round, so the pharmacist gets the marks to pass on.

![Four pills with two look-alike pairs, then the same list with one pair after a maker change](shots/pharmacy.png)

In a simulation on the medicine lists of 2,076 other older adults, with two makers of each medicine in stock, 37% of people went home with look-alike pills. Checking the whole list first brought that to 23%. A simpler version that changes one medicine at a time until nothing helps gets to 24%, so the gain comes from comparing the pills with each other more than from the search itself. If size doesn't count and only color and shape do, it goes from 52% to 47%.

Try it at https://same-pill.vercel.app. It is not medical advice.

## Does it hold up on real pills?

![A real weekly methotrexate tablet beside a real daily folic acid tablet, both round and yellow](web/real/methotrexate-folic-acid.jpg)

Weekly methotrexate on the left, daily folic acid on the right, at the same scale. By the ruler in the photo they are about 6.4 and 7.4 mm, so 1 mm apart. The folic acid is from an older maker. It isn't in today's records, where folic acid is mostly 8 mm, so the video describes it by hand. Photos courtesy of the U.S. National Library of Medicine.

Same Pill draws pills from written records, so it was checked against that library's photos of 195 real pills. An automated reader, not a person, wrote down what it saw without being told the medicine or the mark. The circled mark was there on 188 of the 195, and it was never on the look-alike in 1,570 pairings. [TESTS.md](TESTS.md) lists every miss. One of them was a real fault, now fixed.

## What pharmacists said, and what changed

David Lee, PharmD, PhD, is a geriatric pharmacist who runs [MyRxPro](https://myrxpro.com). The question sent by email was what on the page or the card could mislead someone.

> "When someone takes multiple medications, two different pills often look nearly identical, and pharmacies frequently swap generic manufacturers, changing a pill's color or shape without warning. This tool helps someone spot look-alike pills in a regimen and print a visual reference card before filling a weekly pill organizer."
>
> David Lee, MyRxPro. "MyRxPro and I are providing educational feedback only; this is not an endorsement of the app or its accuracy. Always direct users to confirm any medication question or refill discrepancy with their dispensing pharmacist or treating physician."

| What Dr. Lee said | What changed |
|---|---|
| A real pill may be missing from the records, because they can be late or have gaps and wholesalers switch makers. | The search says so under every list of results, and says to ask the pharmacist. |
| Real pills can look different from the drawings. | Every page says the pills are drawings, and the records were checked against photos of real pills. |
| A printed list can make someone think it was checked for safety. | The card says nobody has checked these medicines for safety. |
| If a stamp is unclear or a refill looks different, hold the dose and call the pharmacy. | The page and the card both say that now, and the card says to check the stamps again after every refill. |
| Put a prompt at the top of the card to ask before loading anything unfamiliar into the weekly pill box. | It is the first line on the card. |
| Say what each pill treats, in large type, without clutter. | Each pill has a line for what it's for, the type is bigger, and the maker's name is gone. |

> "This would be helpful for caregivers filling pill organizers. ... Everything on the card is clear and to the point and is large enough to clearly read everything."
>
> Anne Berg, PharmD, consultant pharmacist

Dr. Berg's feedback led to four more changes.

- A line on the card for the time each pill is taken.
- The brand name next to the generic one.
- A clearer note that the letters may sit in a different place on the real pill.
- A reminder to list vitamins, supplements and store-bought pills too, and to show the card to caregivers, the doctor and the pharmacist.

## Run it

```
cd web && python3 -m http.server 8000
```

Open `http://localhost:8000/#sample` for a sample pill box. There is no server and no account. Your list stays in the browser.

## Why

US poison centers were told about [67,603 medication errors](https://doi.org/10.1080/15563650.2017.1337908) outside health care facilities that had serious results, from 2000 to 2012. Wrong doses, taking the wrong medicine and taking one twice were the common kinds. The study doesn't say how many of those pills looked alike.

Look-alikes have caused trouble at home before. In 2005 [a case report in The Lancet](https://doi.org/10.1016/S0140-6736(05)66873-0) described a pill box that held a diabetes tablet in place of a blood pressure tablet. In 2010 a doctor in India [reported a home](https://doi.org/10.4103/2229-5178.73266) where methotrexate and folic acid tablets of the same size and color were kept in one cover. A pregnant woman who needed the folic acid swallowed a methotrexate tablet. She lost the baby a month later, though the report can't prove the tablet was the cause.

A changed look has a cost too. In [a study of 11,513 heart attack patients](https://doi.org/10.7326/M13-2381), people were more likely to stop a medicine after its pill changed color or shape. So Same Pill keeps the current maker unless a change removes a look-alike. In the simulation 18.5% of pills changed their look at a refill, against 17.9% when a pharmacy always keeps the same maker if it can.

Nobody has tested how many mistakes this prevents.

## How it works

There is no AI model in the app. It is a set of small algorithms, written out in plain JavaScript and Python, so the same list always gives the same answer.

Take an example list of four real pills. Methotrexate is round, yellow and says C7. Folic acid is round, yellow and says C3. Doxazosin, for blood pressure, is round, yellow and says C7 too. Pantoprazole is a white oval that says 97.

| Step | What happens to these four pills |
|---|---|
| Compare every pair | Of the 6 pairs, 3 look alike, and they are all between the yellow ones. |
| Score the letters | C7 and C3 are one real change apart, so they work. C7 and C7 score 0, so no mark can tell methotrexate from doxazosin. |
| Try other makers | Methotrexate is left alone. Of the 8 makers of doxazosin, 5 would still look like another pill on the list. |
| Search the whole list | Three medicines can change, which makes 240 mixes of makers. The search opens 12 branches and picks a pink doxazosin stamped 784. |
| Print the card | One pair is left, methotrexate and folic acid, and the card says to look for C7 and C3. |

The steps below are in the order they run.

**Building the records, once, on a computer**

1. **Record linkage.** `data/pills.py` reads color, shape, size and stamp from the XML labels on DailyMed. `data/build.py` joins them to the FDA product list by drug code, and to the Orange Book by application number and strength. Duplicates are merged, which leaves 15,606 distinct pills and 1,110 medicines.
2. **Text pattern matching.** A label lists two marks but not always which side each is on. `data/sides.py` searches the label's own sentence for words like "on one side" and counts votes for each reading. It settled almost 500 common pills.

**On the page, each time the list changes**

3. **Stamp lookup with a hash index.** `web/lib/same.js` files every pill under the sorted letters of its stamp, so C7 and 7C land in the same place. Typing a stamp checks one short list, not all 15,606 pills.
4. **Pairwise comparison.** `web/lib/tell.js` compares every pill with every other one. Two are look-alikes if the color and shape match and the sizes are within 2 mm. This is a plain rule.
5. **Weighted edit distance.** Dynamic programming counts the changes that turn one mark into another. A normal change costs 1. Swapping characters that look the same on a worn pill, such as O and 0, costs 0.4. So C3 is 1 away from C7, but 010 is only 0.4 away from O10.
6. **Rotation and partial matches.** The same distance is measured with the mark turned upside down, since 6 can be read as 9, and against each stretch of a longer stamp, since the ends can wear off. The lowest score counts.
7. **Smallest set of marks.** It tries every single mark, then every pair of marks, and keeps one that scores at least 1 against all the look-alikes. Ties go to the mark fewer medicines share. When nothing scores 1, it says there is no safe mark.

**At the pharmacy**

8. **Branch and bound search.** `web/lib/shelf.js` looks for the mix of makers with the fewest look-alikes, then the fewest pills that change. It drops a branch as soon as the best it could still do is no better than the best mix found. For the 8 most common medicines with a choice of makers there are 216,000 mixes. The search opens 8,948 branches and ends with as few look-alikes as trying every mix. It stops after 300,000 steps and keeps the best so far.
9. **Local repair.** If a pill still has no safe mark, it tries each single change of maker and keeps the best one, as long as it adds no look-alikes.
10. **One request.** `web/lib/swap.js` checks every single maker change for people whose pharmacy doesn't use Same Pill, and writes the sentence to read to the pharmacist.

Steps 8 to 10 only use makers FDA rates as interchangeable. They leave alone medicines where a small change in dose can matter, such as methotrexate, levothyroxine, warfarin and seizure drugs, and controlled ones such as opioids. That list is in `web/lib/swap.js` and no pharmacist has reviewed it.

**Checking it**

- **Permutation test.** `bench/reports.js` shuffles the medicines in the reported mix-ups 10,000 times to see whether the real pairs look alike more than chance.
- **Monte Carlo simulation.** `bench/prevent.js` stocks a pharmacy at random, by how often each maker is used, and fills the same lists with and without the search.
- **A second program.** `bench/check_cues.py` checks every circled mark and shares no code with the page.

## Tests

`node --test` covers the rules. The rest measure how well it works.

| Question | Result |
|---|---|
| Mixes of makers where weekly methotrexate and daily folic acid look alike | 62% |
| Pairs reported to FDA as confusing to look at that are look-alikes here, against the same medicines shuffled | 15.4% against 7.7% |
| Look-alike mixes of those reported pairs with a safe mark on both pills, where the aim was 95% | 93.8% |
| Marks that turned out to be on the look-alike too, checked by a second program | 0 |
| Look-alike pills given a mark, in one clean run on lists nothing had used | 98.1% |
| The first mark on a pill, if you just use that, is also on the look-alike or one misread letter away | 13.3% |
| Real pills where the circled mark could be read, from photos of 195 pills | 96.4% |
| Real look-alikes that also had the mark, in 1,570 pairings | 0 |
| People with look-alikes after the pharmacy step, simulated | 37% down to 23% |

[TESTS.md](TESTS.md) has the pass marks, written first, and everything the tool got wrong along the way.

```
node --test
node bench/weekly.js
node bench/reports.js
node bench/search.js
node bench/page.mjs http://localhost:8000/
node bench/access.mjs http://localhost:8000/
```

`bench/access.mjs` walks every screen and the card with only the keyboard and checks that each button has a name and every word has enough contrast to read. `bench/page.mjs` clicks through the real page, including on a phone with the largest text. Both need playwright-core and Chrome.

## Related work

Pill finders such as the ones on Drugs.com and WebMD look up one loose pill from its stamp, color and shape. They don't compare the pills one person takes with each other, which is the part Same Pill does.

[Second Look](https://devpost.com/software/second-look-uoge01) checks a photo of a pill against its label. [Same Pill, New Look](https://github.com/perezamadorluisenrique-gif/same-pill-new-look) warns when a refill comes from a new maker and will look different, and it is a separate project despite the name. Both look at one medicine at a time.

The idea that look-alikes should be judged across a whole list isn't new. [Momo and others](https://www.imrpress.com/journal/Pharmazie/74/5/10.1691/ph.2019.8924) scored how alike blister sheets look in Japan and found similar ones for 18% of the cancer patients they checked. [A US pharmacy board column](https://nabp.pharmacy/?p=462364) tells pharmacies to consider buying one of two products from another maker when their bottles look alike on the shelf. A search didn't turn up a tool that picks makers by comparing all of one person's pills with each other.

## Limits

- The FDA reports are sent in by choice, don't name the maker and can repeat the same event. They show these mix-ups happen, not how often.
- The bottle label comes first. The mark is a second check, and methotrexate should stay in its own bottle whatever the stamp says.
- No pharmacist has checked the swap rules or the list of medicines it leaves alone, and the pharmacy page says so.
- The pharmacy numbers come from a simulation. Real shelves, prices and refill dates are not in it.
- Grandma's pills were picked to show the problem. Methotrexate from Teva, the most common maker, is oval and doesn't look like folic acid.
- Nobody in the survey lists takes methotrexate and folic acid together, so these numbers don't count this pair. The veterans study says it is common among people who start methotrexate, but not how often the two pills they get look alike.
- The records cover prescription pills only. You can describe a store-bought pill by its color, shape and letters and it gets compared with the rest, but that is only as good as what you type, and none of the numbers above include it. A DailyMed search for shop folic acid to test this found only three, which is too few to say much. One has no letters and looks like most of the methotrexate, so there the page names the letters on the methotrexate. With no size given, it counts as a match at any size.
- Drawings come from written records. The letters may sit somewhere else on the real pill.
- It won't name a loose pill. Some different medicines share a stamp, and `data/shared-stamps.csv` lists the ones found.
- Two pharmacists gave feedback, but nobody has checked the tool's accuracy or measured how many mistakes it prevents.
- The photo check used clear library photos from the 2010s and an automated reader. No person has tried it with worn pills in their hand.
- The records may be late or have gaps, so a real pill can be missing.
- A pharmacist should settle any doubt. If a pill looks different or its stamp is unclear, hold that dose and call the pharmacy right away. Some medicines are risky to miss, so don't wait to call. Keep taking your others. Don't stop a medicine because of this page.

## Sources

DailyMed, FDA adverse event reports through openFDA, the FDA National Drug Code Directory, the FDA Orange Book, Medicaid State Drug Utilization Data 2025, NHANES, and the NLM Pillbox file for grading. The typeface is Atkinson Hyperlegible Next from the Braille Institute, under the [Open Font License](web/fonts/OFL.txt). The pill photo is from the National Library of Medicine's pill image library. The video's piano piece is original, played on samples from the [Salamander Grand Piano](https://www.npmjs.com/package/@audio-samples/piano-velocity4) by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

Tools used: Claude
