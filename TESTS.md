# Tests

The pass marks were written before each first run. Some tests were run again after fixes, and those later numbers aren't clean first tries. The reviewers mentioned here were AI models (Claude) asked to find faults, not people.

Written 2026-12-27, before the solver has seen a single real medicine list.

**Lists.** People aged 65 and over in the US national health survey (NHANES), taking 2 or more prescriptions. 2017 to 2020 is for building. 2013 to 2016 is held out and run once.
**Pills.** Current US labels from DailyMed. Each medicine on a list gets a strength and a maker drawn by how often Medicaid paid for it in 2025. 20 draws per person, seed 1.
**Look-alike.** Same color, same shape, sizes within 2 mm.

| Check | Pass mark |
|---|---|
| A circled mark that is also on the other pill, read either way up | 0 |
| Look-alike pills that get a mark to look for | 95% or more |

The first check is done by a second program that shares no code with the solver. It uses the same records and the same idea of upside down, so it checks the logic. It can't say whether a person can read the mark on a real pill.
This list had two more checks, for a refill checker that was built, tested and then taken out so the tool does one thing. The code and its results are in the git history under the tag `before-photos`.
Whatever fails gets listed here with the pills involved.

## Results, 2026-12-27

| | Building lists | Held-out lists |
|---|---|---|
| People | 1,861 | 2,049 |
| Lists with a look-alike pair | 36.5% | 35.7% |
| Distinct look-alike cases | 28,262 | 28,238 |
| Marks the second program rejected | 0 | 1 |
| Look-alike pills given a mark | 98.2% | 98.6% |

The held-out run was done once. About 13% of the medicines on the lists have no matching pill, mostly insulin, inhalers, eye drops and medicines that have left the market.

**The one rejected mark.** The solver told the person to look for `WESTWARD` on an amoxicillin capsule stamped `WEST-WARD`. The other pill, an ibuprofen, has nothing like it, so the two would still have been told apart. The mark was shown the wrong way, which could matter for a pill stamped `2.5`. It now shows marks exactly as stamped. The held-out numbers above are from before that change.

**A second change, after seeing the page.** The sample box said to look for `C` on one pill when the other one had a `0`. On a worn pill those look the same, so the solver now treats C, G, O, Q, D and 0 as easy to confuse, and also 1 with 7, 3 with 8, and 4 with 9. It gives up a little more often. The same lists run again give a mark for 97.3% of building cases and 97.6% of the held-out ones, with none rejected. The second number is no longer a clean held-out score, because the solver changed after the first run.

**A third change, after a review.** Makers file the same long tablet as either oval or capsule shaped, and the two were never compared. Now they are. On the same lists, 39.8% of building lists and 39.0% of held-out lists have a look-alike pair, 97.3% and 97.6% of those pills get a mark, and none are rejected. Some marks are only one worn character away from the other pill. The page now says to look closely at those and shows what the other pill says.

**A fourth change, after a review.** The solver used to pick `AN` over `514` because it is shorter, but `AN` is on 44 different medicines, so it was likely to stop working when one more pill was added. Between marks that are equally hard to misread, it now skips ones that are on another pill in the list, then takes the one the fewest medicines carry. On the 2009 to 2012 lists, taking one pill off and putting it back broke the mark on a look-alike 4.9% of the time before and 3.9% now. The share of pills given a mark didn't change, and the second program still rejects none.

**A mark on a pill that looks different.** An AI reviewer added a white levothyroxine stamped `JSP 514` to a list where the page says to look for `514` on the yellow heart pill. The page said nothing about it. If no other mark works, the page and the card now say which other pill has it and what that one looks like. They also point out when two pills are the same medicine.

**Pills that got no mark.** 417 cases in that first held-out run. In 104 the maker's record has no stamp at all. The rest have stamps too close to trust, such as `P 2` next to `RE 23`. The tool says it can't tell those apart.

## Shared stamps

This part was done on an earlier build with 15,534 pills. The file has 15,606 now. The search was for different medicines filed with the same stamp, color, shape and kind, within 2 mm, where Medicaid paid for each more than 1,000 times in 2025. That gave 68 pairs. Both labels were then read for every pair, once.

| After reading the labels | Pairs |
|---|---|
| Same description and same size | 3 |
| Same description, 1 mm apart | 10 |
| A score line, the side or the ink differs | 23 |
| 2 mm apart | 15 |
| The records were misleading and the labels show a clear difference | 15 |
| One label doesn't say enough | 2 |

The three are hydroxyzine 25 mg and quetiapine 50 mg (`50`, white), trazodone 50 mg and liothyronine 25 mcg (`L 2`, white), and paroxetine extended release 25 mg and quetiapine 25 mg (`25`, pink). All pairs are in `data/shared-stamps.csv`.

This does not mean many people have both in one pill box. Run `bench/people.py` for this one. On 4,635 real lists with two or more medicines, 5 people take both medicines from one of the three pairs, and the chance that they also got those exact makers is far below 1%. What it does mean is that a stamp alone is not enough to name a loose pill.

## Preventing look-alikes at the pharmacy

Written 2026-12-28, before running it on the test group.

**The question.** Many medicines come from several makers that FDA rates as interchangeable. If the pharmacy picks among them with the person's whole list in view, how many people still end up with pills that look alike?

**Lists.** The same 2017 to 2020 lists for building. The test group is NHANES 2009 to 2012, people aged 65 and over on 2 or more prescriptions. No version of this project has been run on them.
**Stock.** The pharmacy holds 1, 2 or 3 makers of each medicine, drawn by how much each one sells, with 5 seeds. In a harder version five big companies are ten times as likely to be on the shelf. What a real pharmacy holds is not public, so this part is made up.
**Compared with.** Whatever is picked up, the most common maker in stock, and the maker the person had before if it is there.
**Never changed on looks.** Medicines where a small change in dose can matter, and controlled ones.

| Check | Pass mark |
|---|---|
| With 2 makers in stock, fewer people with look-alikes than each of the three others | 25% fewer or better, on every seed |
| The same with one main supplier | 25% fewer or better, on every seed |
| Pills that change look from last time, against the most common maker | not more |
| One stock list for everyone, picked on the building lists, against the most common maker of each | 25% fewer or better |
| A pick FDA doesn't rate as interchangeable, or a change to a medicine it must leave alone | 0 |

`bench/prevent.js` runs all of it.

### Results on the 2009 to 2012 lists, 2,076 people

| | Most common maker in stock | Same maker as before | Same Pill |
|---|---|---|---|
| 1 maker in stock | 38.0% | 38.0% | 38.0% |
| 2 makers | 37.1% | 37.8% | **23.1%** (23.0 to 23.2 across seeds) |
| 3 makers | 36.5% | 37.8% | **17.6%** (17.5 to 17.8) |
| 2 makers, one main supplier | 37.0% | 37.8% | **23.2%** (23.0 to 23.4) |

Each number is the share of people left with at least one look-alike pair. With two makers in stock, pairs per person fell from 0.72 to 0.38, and 18.5% of pills changed their look from last time. That is fewer than the 28.2% with the most common maker, and just over the 17.9% when the pharmacy keeps the same maker whenever it can. So for less than 1 more changed pill in 100, the share of people with look-alikes drops from 37.8% to 23.1%. All the pass marks were met.

**One stock list for everyone.** With only the most common maker of each medicine, 35.8% of people have look-alikes. Ten changes to that list bring it to 32.0%, forty bring it to 26.7%, and every change that helps brings it to 23.0%. The page shows the ten.

**One change after the first run.** Part of the gain came from pills that were just over the 2 mm line. So for a while the chooser changed makers to avoid pairs that differ only in size. A later review found that this made it suggest a new maker for lists with no look-alikes at all, and a new look has its own risk. Now it only changes a pill to remove a look-alike pair, or when the old maker is out of stock. People with look-alikes stayed at 23.1%, and pills that change look went from 20.7% to 18.5%. If size is ignored completely, so any two pills of the same color and shape count, the most common maker leaves 52.2% and Same Pill 46.6%, up from 41.7% before that fix. The page warns when only size separates two pills.

**Two stricter rules after an AI review.** An AI reviewer read the code and found that it could offer a pill FDA has not rated, and that some controlled medicines were missing from the list it leaves alone. Both are fixed, and `bench/prevent.js` now checks every swap against the Orange Book codes itself. It also turned out that a tablet filed as two colors, such as folic acid that is "yellow to orange", was never compared with plain yellow ones. Now it is. The table above is from after all of this. A later AI review noticed that gabapentin, a seizure drug, was missing from the list too, and it is on it now. Nothing moved by more than 0.3 points.

**Pills left with no mark.** An AI reviewer found a list where methotrexate had no safe mark, and the page suggested changing a harmless pair instead. Now a pill with no mark comes first, and methotrexate counts most. The pharmacy chooser also tries one more change to get a mark for any pill that is left without one. The simulation was run again after that, and the numbers above stayed the same to one decimal.

**What this isn't.** It is a simulation. The stock is made up, everything is filled on the same day, and all makers cost the same. A new look can also make people stop a medicine, so the chooser keeps the current maker when it can. Nobody has measured whether fewer look-alikes means fewer mistakes at home.

## Is this more than a lookup?

Anyone can look up a pill by its stamp. So `bench/simple.js` replaces each solver with the simple rule someone might use instead, on the same 2009 to 2012 lists.

**Which mark to check.** The simple rule is to look for the first mark on the pill. For 5.0% of look-alike pills the other pill has that mark too, read either way up. For another 8.3% it is one easily misread letter away. The solver finds a mark with neither problem for 97.9%, and says so for the rest. The simple rule works most of the time, and the catch is that nobody can tell when it doesn't without comparing the pills.

**Reading the whole stamp.** This is the honest rival. Read everything on both pills and they differ for 99.97% of look-alike pills. So the circle doesn't make a pair possible to tell apart. It says which pills need the care, and it cuts what has to be read from 4.3 characters to 2.8 on average. Whether that makes people faster or more accurate hasn't been tested.

**Which maker to pick.** Two makers in stock, share of people left with look-alikes.

| Rule | |
|---|---|
| Most common maker | 37.1% |
| Any color but white, if there is one | 35.0% |
| One medicine at a time, avoiding the pills already picked | 29.3% |
| The same, over and over until no single change helps | 24.2% |
| Same Pill, the whole list at once | 23.2% |

The last row differs from the table above by 0.1 because the shelves are drawn with another seed. Every method leaves the same medicines alone. Nearly all of the gain comes from comparing the person's pills with each other. Searching every combination adds one more point. An earlier version of this table left out the fourth row and let the simple rules change medicines that Same Pill has to leave alone, and an AI reviewer caught both.

## How much the 39% depends on guesses

The survey names the medicine but not the strength or the maker, so those have to be drawn. `bench/range.py` runs the 2013 to 2016 lists again with other ways to draw them. The brackets are 95% intervals that allow for how the survey picks people.

| How strengths and makers are drawn | People with a look-alike pair |
|---|---|
| By 2025 Medicaid share, as reported | 39.0% (37.0 to 41.1) |
| Makers by 2019 share | 37.6% (35.7 to 39.5) |
| Only the three biggest makers | 39.0% (36.9 to 41.2) |
| Always the most common maker | 37.1% (35.1 to 39.1) |
| Every maker equally likely | 38.4% (36.5 to 40.3) |
| Always the most common strength | 39.8% (37.4 to 42.3) |
| Every strength equally likely | 36.2% (34.3 to 38.2) |
| Every strength and maker equally likely | 36.1% (34.3 to 37.9) |

So the guesses move it between 36% and 40%. What counts as the same size matters more. Within 3 mm it is 44.5%, within 1 mm 29.9%, and with the same size in whole millimeters 14.4%.

## Weekly methotrexate next to daily folic acid

Written 2026-12-28. `bench/weekly.js` lines up every maker of methotrexate 2.5 mg with every maker of folic acid 1 mg that Medicaid paid for in 2025, and weights each mix by how common the two makers are.

| Counts as the same size | Maker mixes that look alike | Of all mixes, no safe mark |
|---|---|---|
| Within 2 mm, the rule used everywhere else | 62.1% | 6.0% |
| Within 1 mm | 0.2% | 0.0% |
| Exactly the same | 0.0% | 0.0% |

So the size line decides this one. The weekly pill is usually 6 mm and the vitamin 8 mm, and side by side you can see it. They count as alike because a person sorting pills often has one in hand, and because a mix-up between these two was reported to the Institute for Safe Medication Practices. The most common methotrexate, from Teva, is oval and doesn't look like any of the vitamins. When the solver has no safe mark, as with `L2` next to `EP 127`, it says so.

The NHANES lists can't say how many people take both. None of them has the two together, most likely because folic acid is often bought or recorded as a supplement.

## Real pill photos

Written on 2026-12-28 before opening any photo in the set except one simvastatin that was used to check the file format.

The page draws pills from written records. This checks those records against photos of real pills from the US National Library of Medicine's pill image library, which stopped in the 2010s. The set is the look-alike pills that got a mark on the 2,049 lists, most common first, keeping the first 195 whose product code has a photo of both sides with a ruler. Added to that are five photos of methotrexate and folic acid, and 99 phone-style photos of 50 of the same pills, drawn at random.

The reader is an AI model that sees only numbered photos. It isn't told the medicine, the record or the mark. It writes down the letters, color, shape and length. Then code compares that with the record. A person hasn't done this reading.

Pass marks:

1. The mark Same Pill circles is read on the real pill for at least 95% of pills.
2. When both pills in a look-alike pair have photos, the mark is never read on the other pill.
3. The length read off the ruler is within 1 mm of the record for at least 90%.

Color and shape have no pass mark, since both are judgment calls, but how often they differ is reported. Every miss gets looked at and listed.

### What happened

Two readings, each by a new reader, of 195 pills.

| | First reading | Second reading | Pass mark |
|---|---|---|---|
| Circled mark read on the real pill | 188 of 195 (96.4%) | 188 of 195 (96.4%) | 95%, passed |
| Mark read on the other pill, 1,570 pairings with both photos | 0 | 0 | 0, passed |
| Length within 1 mm of the record | 191 of 195 | 192 of 195 | 90%, passed |
| Shape differs from the record | 1 | 1 | none set |
| Color word differs from the record | 34 | 31 | none set |

The first scoring gave 185 and 184, just under the pass mark. It used a file of marks saved before a change to how marks are picked, so it wasn't testing what the page shows. The table uses the marks the page shows. Both are here because the scoring changed after seeing the first result.

Every pill where the mark wasn't read, in either reading:

- Amlodipine E57. The E is stamped as a round Є, and one reading left it as unreadable.
- Sotalol. The mark is SO and one reading took it for S0.
- Losartan 112. The stamp is faint and split by the score line.
- Diazepam 3926. One digit was unclear in one reading.
- Meloxicam 7.5. The record splits the stamp into U, L, 7 and 5. The page circled a lone U, but the pill says UL.
- Ramipril and temazepam capsules. The words wrap around, so neither photo shows them whole.
- Dexlansoprazole. TAP is printed as a logo and neither reading made out the letters.
- Metoclopramide. The photo shows BL 92 and today's record says TV 2204, so the pill has changed since the photo or one of them is wrong.

The meloxicam one was a real fault. Letters or digits that a record splits up are no longer circled alone. That left 97.6% of look-alike pills with a mark, and the second program still found none on the other pill.

The color words differ a lot, mostly between neighbors such as brown and orange or orange and peach. Same Pill decides what looks alike from the record's color, so it can miss a pair that looks alike in real life. That is why it also warns about near colors.

The 99 phone-style photos show how hard a stamp is to read. Most show one side from a distance. The reader could make out some lettering in about half (54 and 53), and in 6 of those it didn't match the record. So Same Pill asks for the letters and doesn't try to read a photo.

## Folic acid from a shop

Written on 2026-12-28 before opening or searching for any of these records.

The numbers above only cover folic acid sold on prescription. Many people buy it off the shelf, and those pills aren't in Same Pill's records. The person has to describe the pill by hand. This checks what happens when they do.

The set is every DailyMed label that isn't a prescription label, where folic acid is the only active ingredient and the product is a tablet or capsule to swallow. Repeats with the same maker, color, shape, size and stamp count once. A label with no color or no shape can't be compared, so it is counted and left out. Each one is typed in the way a person would, with the color, shape, size and stamp from its label, and lined up with every maker of methotrexate 2.5 mg, weighted by how common that maker is. There is no sales data for the shop pills, so they all count the same.

Pass marks:

1. When the two look alike within 2 mm, Same Pill gives a mark for the methotrexate in at least 95% of the mixes.
2. That mark is never on the shop pill, checked by a second program.

Also reported are how many shop pills have no stamp, how often the two look alike, and how many mixes have no safe mark for the vitamin. If fewer than 10 shop pills can be used, the write-up will say the test is too small to mean much.

### What happened

DailyMed has 434 labels that mention folic acid, and 95 of them list nothing else in the title. Those 95 were downloaded. Only three are shop tablets with folic acid alone. That is under the ten that was set, so this test is too small to mean much. It wasn't widened to get a bigger number.

| Shop pill | Look alike with methotrexate, within 2 mm | Within 1 mm | Methotrexate gets a mark | Vitamin gets a mark |
|---|---|---|---|---|
| Marlex 400 mcg, F4, 9 mm | 0% | 0% | | |
| Marlex 800 mcg, F8, 9 mm | 0% | 0% | | |
| Trivia 400 mcg, no stamp, 5 mm | 61.8% | 61.8% | every look-alike mix | never |

All three are round and yellow. Both pass marks were met, though only one of the three pills ever looked alike, so they were barely tested. None of the marks was on the shop pill.

The Trivia one is worth knowing about. It is 1 mm smaller than most methotrexate, where the prescription vitamins are 2 mm bigger, so size doesn't help. It also has no stamp. The page used to say "The stamp can't settle this one" beside it, which wasn't much help when the methotrexate does have a mark. Now it says the vitamin has no letters and names the ones on the other pill.

Shop vitamins don't have to be on DailyMed and most aren't, so this can't say how common any of this is. `node bench/shop.js` runs it.

## Do real mix-ups happen between pills this calls look-alikes?

Written on 2026-12-28 before looking at which medicines were reported together. The reports had already been counted, along with the yearly totals and the medicines named most often.

Everything above checks records against records or photos. This one asks if "look alike" here means anything for real people. FDA collects reports from patients, pharmacists and doctors, and some are filed under "product appearance confusion".

The set is every US report with that term where exactly two different medicines are listed as suspects and both are pills in Same Pill's records. Each pair of medicines counts once. A pair's score is the chance that the two look alike by the rule used everywhere else, same color and shape and within 2 mm, if the makers and strengths are drawn by how often Medicaid paid for each one in 2025.

To compare, which medicine goes with which is shuffled 10,000 times among the same reported medicines. So a medicine that is common, or white and round, counts the same on both sides.

Pass mark. The mean score of the reported pairs is higher than at least 95% of the shuffles. With fewer than 20 pairs the write-up will say it is too small to mean much.

Also reported is the same thing with a 1 mm limit, and with color and shape only. A second, larger set is US reports of a wrong product or wrong drug given, leaving out any that mention confusing names, scored the same way.

These reports are sent in by choice. They don't prove what caused a mistake or show how common one is, and they don't say which maker's pill it was.

### Results

`data/reports.py` reads the reports and `bench/reports.js` scores them. FDA had 637 US reports with the term on the day of the search. 249 named exactly two medicines as suspects, and 76 of those had both as pills in Same Pill's records. They make 58 different pairs.

| Counts as a look-alike | Pairs from real reports | Same medicines, shuffled | Shuffles it beat |
|---|---|---|---|
| Same color and shape, within 2 mm | 15.4% | 7.7% | all 10,000 |
| Same color and shape, within 1 mm | 9.4% | 5.1% | 99.8% |
| Same color and shape, any size | 24.8% | 15.2% | all 10,000 |

It passed. Pills that real people found confusing are about twice as likely to be look-alikes here as the same medicines paired at random.

It isn't close to 100%, for two reasons. The reports don't name the maker, so each pair is averaged over every maker, and most makers of a pair don't match. Some reports are also about bottles or labels that look alike, not pills.

The second set, wrong medicine given with no name mix-up mentioned, has 243 pairs. They look alike 10.5% of the time against 6.4% shuffled, again higher than every shuffle.

Three of the 76 reports are methotrexate and folic acid, all from 2019. [One of them](https://api.fda.gov/drug/event.json?search=safetyreportid:16887039) says methotrexate was taken daily and folic acid every Monday, which is the wrong way round. The person had a low platelet count and went to the hospital. Reports can repeat the same event, so the pair counts once.

## Does Same Pill help with the pairs people reported?

Written on 2026-12-28 before running it. The set is the same 58 pairs, and for each one every mix of makers that looks alike within 2 mm, weighted the same way. The solver has to find a safe mark on both pills. A pair's score is the share of its look-alike mixes where it does. The second program checks every mark.

Pass marks. The mean score over the pairs that have a look-alike mix is 95% or more, and no mark is on the other pill.

### Results

It missed. 49 of the 58 pairs have at least one look-alike mix of makers. On average the solver found a safe mark on both pills for 93.8% of a pair's look-alike mixes, and the pass mark was 95%. The second program found no mark that was also on the other pill.

The misses are mixes where no mark can be trusted. The worst real one is ibuprofen and sevelamer, which came up in nine of the reports. One maker's ibuprofen 800 mg is stamped I8, and one maker's sevelamer 800 mg is stamped I and 8. Same Pill says it can't tell those apart by the letters. The solver was left alone after this, because a mark that might be wrong is worse than no mark.

## One clean run at the end

Written on 2026-12-28 before running it. The solver changed after its first held-out run, so the 97.6% isn't a clean score. The code in `web/lib/tell.js` is now frozen at commit 98fb2e6, and it runs once on the 1999 to 2004 surveys, which nothing here has used. People aged 65 and over on two or more prescriptions, 20 draws each, seed 1, the same as before. Those lists are old, so some medicines have left the market and won't match a pill.

Pass marks. 95% or more of look-alike pills get a mark, and the second program rejects none.

### Results

Passed. 2,689 people had at least two medicines that match a pill, and 80% of the medicines on all the lists matched one. 98.1% of the look-alike pills got a mark, over 29,631 distinct cases, and the second program rejected none. On these older lists 30.8% of people had look-alike pills within 2 mm, 23.2% within 1 mm and 10.6% at the same size.
