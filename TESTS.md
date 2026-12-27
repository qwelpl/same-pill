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
