# Tests, written before running them

Written 2026-12-27, before the solver has seen a single real medicine list.

**Lists.** People aged 65 and over in the US national health survey (NHANES), taking 2 or more prescriptions. 2017 to 2020 is for building. 2013 to 2016 is held out and run once.
**Pills.** Current US labels from DailyMed. Each medicine on a list gets a strength and a maker drawn by how often Medicaid paid for it in 2025. 20 draws per person, seed 1.
**Look-alike.** Same color, same shape, sizes within 2 mm.

| Check | Pass mark |
|---|---|
| A circled mark that is also on the other pill, read either way up | 0 |
| Look-alike pills that get a mark to look for | 95% or more |
| Two different medicines called the same on a refill | 0 |
| A pill named from a stamp two medicines share | 0 |

The first check is done by a second program that shares no code with the solver.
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

**Pills that got no mark.** 417 held-out cases. In 104 the maker's record has no stamp at all. The rest have stamps too close to trust, such as `P 2` next to `RE 23`. The tool says it can't tell those apart.

## Shared stamps

15,534 distinct prescription pills. We looked for different medicines filed with the same stamp, color, shape and kind, within 2 mm, where Medicaid paid for each more than 1,000 times in 2025. That gave 68 pairs. We then read both labels for every pair, once.

| After reading the labels | Pairs |
|---|---|
| Same description and same size | 3 |
| Same description, 1 mm apart | 10 |
| A score line, the side or the ink differs | 23 |
| 2 mm apart | 15 |
| The records were misleading and the labels show a clear difference | 15 |
| One label doesn't say enough | 2 |

The three are hydroxyzine 25 mg and quetiapine 50 mg (`50`, white), trazodone 50 mg and liothyronine 25 mcg (`L 2`, white), and paroxetine extended release 25 mg and quetiapine 25 mg (`25`, pink). All pairs are in `data/shared-stamps.csv`.

This does not mean many people have both in one pill box. On 4,635 real lists with two or more medicines, 5 people take both medicines from one of the three pairs, and the chance that they also got those exact makers is far below 1%. What it does mean is that a stamp alone is not enough to name a loose pill.

## Refill check

The question is whether a new pill is the medicine on the bottle. We paired up every commonly dispensed pill with every other pill of the same drug, which gives about 205,000 refills, most of them wrong on purpose. Answers are graded against RxNorm codes from a 2020 National Library of Medicine file that the tool never reads.

| Answer | Graded | Disagree with RxNorm |
|---|---|---|
| Same medicine | 11,511 | 46 |
| Not the same | 70,377 | 76 |

We read all of them, grouped by medicine. The 46 are brands or older wording for the same product, such as Wellbutrin XL and 24 hour bupropion XL, or Levoxyl and levothyroxine. Of the 76, 16 are the same product with its strength written another way, such as potassium chloride 750 mg and 10 mEq. The tool says no to those and it shouldn't. The other 60 are diltiazem capsules that RxNorm puts under one code while FDA keeps generics for Cardizem CD and for Tiazac in separate groups. There the tool follows FDA.

About 12% of real refills from a new maker get "can't tell", mostly slow release pills FDA hasn't rated against each other.

All 693 pills on a shared stamp get "can't tell". So do all but 17 of 10,102 tries with only one side typed, and those 17 were right.

**What the first version got wrong.** It said yes to 12 hour bupropion 150 mg in place of 24 hour bupropion 150 mg, because the drug, the strength and the words "extended release" all match. It also mixed slow release types of metformin. It now follows FDA's Orange Book ratings, and slow release pills with no matching rating never get a yes. It also used to say "different medicine" when someone typed one side of the right pill. Now it asks for the other side.

This grading was used to find and fix those mistakes, so it isn't a held-out score.
